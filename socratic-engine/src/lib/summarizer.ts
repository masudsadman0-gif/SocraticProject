/* ============================================================
   CONTEXT SUMMARIZER
   Compresses conversation history to fit within the 8K context
   window. Maintains a sliding window of recent messages + a
   running summary of older exchanges.
   ============================================================ */

import { estimateTokens } from './tokenTracker';
import { MAX_CONTEXT_TOKENS } from './cerebras';

interface HistoryMessage {
  role: string;
  content: string;
}

/** Budget allocation: system prompt ~1500 tokens, completion ~1500 tokens, 
 *  leaving ~5192 tokens for history */
const HISTORY_TOKEN_BUDGET = MAX_CONTEXT_TOKENS - 3000;
const RECENT_MESSAGES_COUNT = 4;

/**
 * Compress conversation history to fit within token budget.
 * Strategy:
 * 1. Keep the last N messages in full (most recent context)
 * 2. Summarize everything older into a condensed narrative
 * 3. If even recent messages exceed budget, truncate them
 */
export function compressHistory(
  messages: HistoryMessage[],
  existingSummary?: string
): { compressedHistory: HistoryMessage[]; summary: string } {
  if (messages.length <= RECENT_MESSAGES_COUNT) {
    return {
      compressedHistory: messages,
      summary: existingSummary || '',
    };
  }

  const recentMessages = messages.slice(-RECENT_MESSAGES_COUNT);
  const olderMessages = messages.slice(0, -RECENT_MESSAGES_COUNT);

  // Build summary of older messages
  const olderSummary = buildSummary(olderMessages, existingSummary);

  // Check if everything fits
  const summaryTokens = estimateTokens(olderSummary);
  const recentTokens = recentMessages.reduce(
    (sum, m) => sum + estimateTokens(m.content),
    0
  );

  if (summaryTokens + recentTokens <= HISTORY_TOKEN_BUDGET) {
    const result: HistoryMessage[] = [
      { role: 'system', content: `[SESSION CONTEXT]\n${olderSummary}` },
      ...recentMessages,
    ];
    return { compressedHistory: result, summary: olderSummary };
  }

  // If still too large, truncate recent messages
  const truncatedRecent = recentMessages.map((m) => ({
    role: m.role,
    content: truncateContent(m.content, 800),
  }));

  const result: HistoryMessage[] = [
    { role: 'system', content: `[SESSION CONTEXT]\n${truncateContent(olderSummary, 1000)}` },
    ...truncatedRecent,
  ];
  return { compressedHistory: result, summary: olderSummary };
}

function buildSummary(messages: HistoryMessage[], existing?: string): string {
  const parts: string[] = [];

  if (existing) {
    parts.push(existing);
  }

  // Extract key points from older messages
  for (const msg of messages) {
    const role = msg.role === 'user' ? 'User' : 'AI';
    const condensed = condenseLine(msg.content);
    if (condensed) {
      parts.push(`- ${role}: ${condensed}`);
    }
  }

  return parts.join('\n');
}

/** Extract the first meaningful sentence from content */
function condenseLine(content: string): string {
  const cleaned = content.replace(/```[\s\S]*?```/g, '[code block]').trim();
  const firstLine = cleaned.split('\n')[0];
  return firstLine.length > 200 ? firstLine.slice(0, 197) + '...' : firstLine;
}

/** Hard truncate with ellipsis */
function truncateContent(content: string, maxChars: number): string {
  if (content.length <= maxChars) return content;
  return content.slice(0, maxChars - 3) + '...';
}

/**
 * Generate a prompt asking the LLM to produce a summary.
 * Used when the Synthesizer agent runs.
 */
export function getSynthesisPrompt(messages: HistoryMessage[]): string {
  const transcript = messages
    .map((m) => `[${m.role}]: ${condenseLine(m.content)}`)
    .join('\n');

  return `Analyze this research session transcript and produce a structured summary.
Focus ONLY on:
1. Proven architectural decisions and their rationale
2. Key methodology breakthroughs  
3. Unresolved open questions
4. The evolution of the core system design

Strip away all failed code attempts, syntax errors, and mechanical debugging.
Frame the progress around the brilliance and potential of the work.

TRANSCRIPT:
${transcript}

Respond in clean Markdown with sections: ## Breakthroughs, ## Architecture Decisions, ## Open Questions`;
}
