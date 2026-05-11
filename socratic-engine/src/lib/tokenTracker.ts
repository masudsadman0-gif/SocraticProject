/* ============================================================
   TOKEN TRACKER
   Server-side daily token budget enforcement.
   Resets at midnight UTC. Uses in-memory counter (resets on cold start).
   For production, swap with Redis or a database counter.
   ============================================================ */

import { DAILY_TOKEN_LIMIT, DAILY_TOKEN_SAFETY_BUFFER } from './cerebras';
import type { TokenBudget, TokenUsage } from './types';

interface TokenState {
  used: number;
  date: string; // YYYY-MM-DD UTC
}

let state: TokenState = {
  used: 0,
  date: getTodayUTC(),
};

function getTodayUTC(): string {
  return new Date().toISOString().split('T')[0];
}

function ensureDateFresh(): void {
  const today = getTodayUTC();
  if (state.date !== today) {
    // New day — reset the counter
    state = { used: 0, date: today };
  }
}

/** Record tokens consumed by a request */
export function recordTokenUsage(usage: TokenUsage): void {
  ensureDateFresh();
  state.used += usage.totalTokens;
}

/** Check if we can afford an estimated token cost */
export function canAfford(estimatedTokens: number): boolean {
  ensureDateFresh();
  return (state.used + estimatedTokens) < DAILY_TOKEN_SAFETY_BUFFER;
}

/** Get current budget snapshot */
export function getTokenBudget(): TokenBudget {
  ensureDateFresh();
  const remaining = Math.max(0, DAILY_TOKEN_LIMIT - state.used);
  const percentUsed = Math.min(100, (state.used / DAILY_TOKEN_LIMIT) * 100);

  // Calculate next midnight UTC
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);

  return {
    used: state.used,
    limit: DAILY_TOKEN_LIMIT,
    remaining,
    percentUsed,
    resetAt: tomorrow.toISOString(),
  };
}

/** Estimate token count from text (rough heuristic: ~4 chars per token) */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
