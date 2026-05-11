/* ============================================================
   CEREBRAS CLIENT SINGLETON
   Reuse single instance to benefit from TCP warming (lower TTFT).
   ============================================================ */

import Cerebras from '@cerebras/cerebras_cloud_sdk';

let clientInstance: Cerebras | null = null;

export function getCerebrasClient(): Cerebras {
  if (!clientInstance) {
    const apiKey = process.env.CEREBRAS_API_KEY;
    if (!apiKey) {
      throw new Error(
        'CEREBRAS_API_KEY environment variable is not set. ' +
        'Add it to .env.local or your Vercel environment.'
      );
    }
    clientInstance = new Cerebras({ apiKey });
  }
  return clientInstance;
}

/** Available models on the Cerebras free tier */
export const MODELS = {
  /** Fast, cheap — good for routing and classification */
  FAST: 'llama3.1-8b',
  /** High quality — good for complex reasoning */
  QUALITY: 'llama3.1-8b',
} as const;

/** Context window limit for free tier */
export const MAX_CONTEXT_TOKENS = 8192;

/** Safety buffer — stop accepting requests at this threshold */
export const DAILY_TOKEN_LIMIT = 1_000_000;
export const DAILY_TOKEN_SAFETY_BUFFER = 950_000;
