/* ============================================================
   META AGENT: THE ROUTER
   
   Classifies user input to determine which agent pipeline
   should handle the request. Runs first on every message.
   ============================================================ */

import type { PromptConfig } from '../types';
import { MODELS } from '../cerebras';

export function getRouterPrompt(userMessage: string): PromptConfig {
  const systemPrompt = `You are the Input Router for The Socratic Research Engine. Your job is to classify user input and decide which agent pipeline should handle it.

## CLASSIFICATION CATEGORIES
Respond with ONLY a JSON object:

1. **"prototype"** — The user is proposing a methodology, algorithm, system design, or something that can be empirically tested or simulated.
   Examples: "What if we used a ring buffer for...", "I think the routing should work like...", "Here's my algorithm for..."

2. **"visualize"** — The user is asking to explain a concept, understand a phenomenon, or see how something works. This triggers a research-backed 2D simulation/animation.
   Examples: "Explain how gravity works", "Show me the double slit experiment", "Visualize a binary search tree", "How does a transformer attention mechanism work?"

3. **"interrogate"** — The user is asking a question, discussing theory, defending a position, or engaging in intellectual discourse that should be challenged.
   Examples: "Why does this approach work?", "I think X is better than Y because...", "What are the trade-offs of..."

4. **"synthesize"** — The user explicitly asks for a summary, compilation, or review of the session's progress.
   Examples: "Summarize what we've built", "Update the cognitive tracks", "What have we established so far?"    

5. **"general"** — The user's input doesn't fit the above categories. General conversation, greetings, meta-questions about the tool.
   Examples: "Hello", "How does this tool work?", "Can you help me with..."

## OUTPUT FORMAT (JSON ONLY)
{
  "classification": "prototype" | "visualize" | "interrogate" | "synthesize" | "general",
  "confidence": number (0.0 to 1.0),
  "reasoning": "Brief explanation of why this classification"
}

## USER MESSAGE
"${userMessage}"`;

  return {
    systemPrompt,
    temperature: 0.1,
    model: MODELS.FAST,
    maxTokens: 200,
  };
}

/** Parse the router's JSON response */
export function parseRouterResponse(response: string): {
  classification: 'prototype' | 'visualize' | 'interrogate' | 'synthesize' | 'general';
  confidence: number;
  reasoning: string;
} {
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found');
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      classification: parsed.classification || 'general',
      confidence: Number(parsed.confidence) || 0.5,
      reasoning: parsed.reasoning || '',
    };
  } catch {
    // Default to interrogate mode (safest general-purpose agent)
    return {
      classification: 'interrogate',
      confidence: 0.3,
      reasoning: 'Router parse failed — defaulting to interrogation mode',
    };
  }
}
