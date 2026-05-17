import { StateGraph, Annotation, END, START } from '@langchain/langgraph';
import { getCerebrasClient } from './cerebras';
import { getRouterPrompt, parseRouterResponse } from './prompts/router';
import { getPrototyperPrompt } from './prompts/prototyper';
import { getVisualizerPrompt } from './prompts/visualizer';
import { getInterrogatorPrompt } from './prompts/interrogator';
import { getSynthesizerPrompt } from './prompts/synthesizer';
import { getSentimentPrompt, parseSentimentResponse, getRealignmentPrompt } from './prompts/sentimentMonitor';  
import { getResonanceDetectorPrompt, parseResonanceDetection } from './prompts/resonanceEngine';
import { searchSimilarDocuments } from './rag/vectorStore';
import { compressHistory } from './summarizer';

export const SocraticStateAnnotation = Annotation.Root({
  messages: Annotation<Array<{role: string; content: string}>>({
    reducer: (x, y) => x.concat(y),
    default: () => [],
  }),
  lastUserMessage: Annotation<string>({
    reducer: (x, y) => y,
    default: () => '',
  }),
  retrievedContext: Annotation<string>({
    reducer: (x, y) => y,
    default: () => '',
  }),
  routing: Annotation<{ classification: string; confidence: number; reasoning: string }>({
    reducer: (x, y) => y,
    default: () => ({ classification: 'interrogate', confidence: 1, reasoning: '' }),
  }),
  sentimentFlags: Annotation<Record<string, unknown> | null>({
    reducer: (x, y) => y,
    default: () => null,
  }),
  finalResponse: Annotation<string>({
    reducer: (x, y) => y,
    default: () => '',
  }),
});

const retrieveNode = async (state: typeof SocraticStateAnnotation.State) => {
  if (!state.lastUserMessage) return {};
  try {
    const docs = await searchSimilarDocuments(state.lastUserMessage, 3);
    return { retrievedContext: docs.map(d => d.pageContent).join('\n\n') };
  } catch {
    return { retrievedContext: '' };
  }
};

const routerNode = async (state: typeof SocraticStateAnnotation.State) => {
  const routerConfig = getRouterPrompt(state.lastUserMessage);
  const client = getCerebrasClient();
  try {
    const res: Record<string, unknown> = await client.chat.completions.create({
      model: routerConfig.model,
      messages: [
        { role: 'system', content: routerConfig.systemPrompt },
        { role: 'user', content: state.lastUserMessage },
      ],
      temperature: routerConfig.temperature,
      max_tokens: routerConfig.maxTokens,
    });
    const content = (res.choices as Array<{message?: {content?: string}}>)?.[0]?.message?.content || '';
    return { routing: parseRouterResponse(content) };
  } catch {
    return { routing: { classification: 'interrogate', confidence: 0, reasoning: 'fallback' } };
  }
};

const sentimentNode = async (state: typeof SocraticStateAnnotation.State) => {
  const recentMessages = state.messages.slice(-3).map(m => m.content);
  if (recentMessages.length < 3) return {};

  const sentimentConfig = getSentimentPrompt(recentMessages);
  const client = getCerebrasClient();
  try {
    const res: Record<string, unknown> = await client.chat.completions.create({
      model: sentimentConfig.model,
      messages: [
        { role: 'system', content: sentimentConfig.systemPrompt },
        { role: 'user', content: 'Analyze these messages.' },
      ],
      temperature: sentimentConfig.temperature,
      max_tokens: sentimentConfig.maxTokens,
    });
    const content = (res.choices as Array<{message?: {content?: string}}>)?.[0]?.message?.content || '';
    return { sentimentFlags: parseSentimentResponse(content) };
  } catch {
    return {};
  }
};

const gatherNode = () => ({});

const decideNextStep = (state: typeof SocraticStateAnnotation.State) => {
  if (state.sentimentFlags && typeof state.sentimentFlags === 'object' && 'should_intervene' in state.sentimentFlags && state.sentimentFlags.should_intervene) return 'realign';
  return 'agent';
};

const agentNode = async (state: typeof SocraticStateAnnotation.State, config?: import('@langchain/core/runnables').RunnableConfig) => {
  const { routing, lastUserMessage, retrievedContext, messages } = state;
  const configurable = config?.configurable as Record<string, unknown> | undefined;
  const controller = configurable?.controller as ReadableStreamDefaultController | undefined;
  const encoder = configurable?.encoder as TextEncoder | undefined;

  let promptConfig;
  let agentType = 'interrogator';
  let variant = 'interrogation';

  switch (routing.classification) {
    case 'prototype':
      agentType = 'prototyper';
      variant = 'execution';
      promptConfig = getPrototyperPrompt({ previousResults: retrievedContext });
      break;
    case 'visualize':
      agentType = 'visualizer';
      variant = 'visualization';
      promptConfig = getVisualizerPrompt({ topic: lastUserMessage });
      break;
    case 'synthesize':
      agentType = 'synthesizer';
      variant = 'synthesis';
      promptConfig = getSynthesizerPrompt(messages.map(m => `[${m.role}]: ${m.content}`).join('\n'), retrievedContext);
      break;
    case 'interrogate':
    case 'general':
    default:
      agentType = 'interrogator';
      variant = 'interrogation';
      promptConfig = getInterrogatorPrompt({ prototypeResults: retrievedContext, analogies: '' });
      break;
  }

  if (controller && encoder) {
    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'metadata', agent: agentType, variant })}\n\n`));
  }

  const { compressedHistory } = compressHistory(messages);
  const client = getCerebrasClient();

  try {
    const stream: AsyncIterable<Record<string, unknown>> = await client.chat.completions.create({
      model: promptConfig.model,
      messages: [
        { role: 'system', content: promptConfig.systemPrompt },
        ...compressedHistory.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
        { role: 'user', content: lastUserMessage },
      ],
      temperature: promptConfig.temperature,
      max_tokens: promptConfig.maxTokens,
      stream: true,
    });

    let fullResponse = '';
    for await (const chunk of stream) {
      const content = (chunk.choices as Array<{delta?: {content?: string}}>)?.[0]?.delta?.content || '';
      if (content) {
        fullResponse += content;
        if (controller && encoder) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', content, agent: agentType, variant })}\n\n`));
        }
      }
    }
    return { finalResponse: fullResponse };
  } catch (error) {
    console.error('Cerebras API Error:', error);
    return { finalResponse: 'I seem to have encountered an error processing that. Could you try rephrasing your proposition?' };
  }
};

const realignNode = async (state: typeof SocraticStateAnnotation.State, config?: import('@langchain/core/runnables').RunnableConfig) => {
  const configurable = config?.configurable as Record<string, unknown> | undefined;
  const controller = configurable?.controller as ReadableStreamDefaultController | undefined;
  const encoder = configurable?.encoder as TextEncoder | undefined;
  if (controller && encoder) {
    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'metadata', agent: 'sentiment', variant: 'sentiment' })}\n\n`));
  }

  const promptConfig = getRealignmentPrompt(
    'The system detected signs of cognitive friction in your recent messages.',
    state.retrievedContext,
    state.lastUserMessage
  );

  const client = getCerebrasClient();
  let fullResponse = '';
  try {
    const { compressedHistory } = compressHistory(state.messages);
    const stream: AsyncIterable<Record<string, unknown>> = await client.chat.completions.create({
      model: promptConfig.model,
      messages: [
        { role: 'system', content: promptConfig.systemPrompt },
        ...compressedHistory.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
        { role: 'user', content: state.lastUserMessage },
      ],
      temperature: promptConfig.temperature,
      max_tokens: promptConfig.maxTokens,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = (chunk.choices as Array<{delta?: {content?: string}}>)?.[0]?.delta?.content || '';
      if (content) {
        fullResponse += content;
        if (controller && encoder) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', content, agent: 'sentiment', variant: 'sentiment' })}\n\n`));
        }
      }
    }
  } catch {
     console.error("Error occurred");
  }
  return { finalResponse: fullResponse };
};

const resonanceNode = async (state: typeof SocraticStateAnnotation.State, config?: import('@langchain/core/runnables').RunnableConfig) => {
  const configurable = config?.configurable as Record<string, unknown> | undefined;
  const controller = configurable?.controller as ReadableStreamDefaultController | undefined;
  const encoder = configurable?.encoder as TextEncoder | undefined;
  if (state.finalResponse.length > 50) {
    try {
      const resonanceConfig = getResonanceDetectorPrompt(state.finalResponse, state.lastUserMessage);
      const client = getCerebrasClient();
      const res: Record<string, unknown> = await client.chat.completions.create({
        model: resonanceConfig.model,
        messages: [
          { role: 'system', content: resonanceConfig.systemPrompt },
          { role: 'user', content: 'Detect analogies.' }
        ],
        temperature: resonanceConfig.temperature,
        max_tokens: resonanceConfig.maxTokens,
      });
      const content = (res.choices as Array<{message?: {content?: string}}>)?.[0]?.message?.content || '';
      const detection = parseResonanceDetection(content);
      if (detection?.detected && detection.sourceDomain && detection.targetDomain) {
        const analogyData = {
          id: `analogy-${Date.now()}`,
          sourceDomain: detection.sourceDomain,
          targetDomain: detection.targetDomain,
          connection: detection.connection || '',
          timestamp: Date.now(),
        };
        if (controller && encoder) {
           controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done', analogyData })}\n\n`));    
        }
      }
    } catch {}
  }
  return {};
};

const workflow = new StateGraph(SocraticStateAnnotation)
  .addNode('retrieve', retrieveNode)
  .addNode('router', routerNode)
  .addNode('sentiment', sentimentNode)
  .addNode('gather', gatherNode)
  .addNode('agent', agentNode)
  .addNode('realign', realignNode)
  .addNode('resonance', resonanceNode)
  .addEdge(START, 'retrieve')
  .addEdge(START, 'router')
  .addEdge(START, 'sentiment')
  .addEdge('retrieve', 'gather')
  .addEdge('router', 'gather')
  .addEdge('sentiment', 'gather')
  .addConditionalEdges('gather', decideNextStep, {
    realign: 'realign',
    agent: 'agent'
  })
  .addEdge('realign', 'resonance')
  .addEdge('agent', 'resonance')
  .addEdge('resonance', END);

export const socraticGraph = workflow.compile();
