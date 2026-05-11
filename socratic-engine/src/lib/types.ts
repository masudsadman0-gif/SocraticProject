/* ============================================================
   THE SOCRATIC RESEARCH ENGINE — Core Type Definitions
   ============================================================ */

/** Which agent produced this message */
export type AgentType =
  | 'user'
  | 'router'
  | 'prototyper'
  | 'visualizer'
  | 'interrogator'
  | 'sentiment'
  | 'resonance'
  | 'synthesizer';

/** The visual card variant to render */
export type MessageCardVariant =
  | 'user'
  | 'execution'    // Prototyper sandbox result
  | 'visualization' // Dynamic simulation
  | 'interrogation' // Socratic challenge
  | 'resonance'    // Cross-domain insight
  | 'sentiment'    // Impact realignment alert
  | 'synthesis'    // Session compilation
  | 'system';      // System/router info

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent: AgentType;
  variant: MessageCardVariant;
  timestamp: number;
  tokenUsage?: TokenUsage;
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  /** Temperature used for this generation */
  temperature?: number;
  /** Model used */
  model?: string;
  /** Cross-domain analogy data */
  analogyData?: AnalogyEntry;
  /** Sentiment analysis result */
  sentimentFlags?: SentimentFlags;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface TokenBudget {
  used: number;
  limit: number;
  remaining: number;
  percentUsed: number;
  resetAt: string; // ISO datetime for next reset
}

export interface SentimentFlags {
  fragmented: boolean;
  hyper_fixated: boolean;
  erratic: boolean;
  friction_score: number; // 0-1
  should_intervene: boolean;
}

export interface AnalogyEntry {
  id: string;
  sourceDomain: string;
  targetDomain: string;
  connection: string;
  timestamp: number;
}

export interface CognitiveTrackEntry {
  id: string;
  title: string;
  content: string;
  category: 'architecture' | 'methodology' | 'breakthrough' | 'insight';
  timestamp: number;
}

export interface Session {
  id: string;
  title: string;
  messages: Message[];
  cognitiveTracks: CognitiveTrackEntry[];
  analogies: AnalogyEntry[];
  createdAt: number;
  updatedAt: number;
}

/** Request body for /api/chat */
export interface ChatRequest {
  message: string;
  sessionId: string;
  history: Array<{ role: string; content: string }>;
  cognitiveTracks: string;
  analogies: string;
}

/** Streaming chunk from API */
export interface StreamChunk {
  type: 'content' | 'metadata' | 'error' | 'done';
  content?: string;
  agent?: AgentType;
  variant?: MessageCardVariant;
  tokenUsage?: TokenUsage;
  analogyData?: AnalogyEntry;
  sentimentFlags?: SentimentFlags;
  cognitiveUpdate?: string;
}

/** Agent routing decision */
export interface RoutingDecision {
  primaryAgent: AgentType;
  secondaryAgents: AgentType[];
  reasoning: string;
}

/** Prompt template configuration */
export interface PromptConfig {
  systemPrompt: string;
  temperature: number;
  model: string;
  maxTokens: number;
}
