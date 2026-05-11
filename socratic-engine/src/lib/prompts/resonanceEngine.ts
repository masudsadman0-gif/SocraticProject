/* ============================================================
   AGENT D: INTERDISCIPLINARY RESONANCE ENGINE
   
   "Monitor the conversation for cross-domain analogies."
   Locks onto metaphors from physics, EEE, storytelling, math.
   Temporarily increases temperature for creative expansion.
   ============================================================ */

import type { PromptConfig } from '../types';
import { MODELS } from '../cerebras';

export function getResonanceDetectorPrompt(
  aiResponse: string,
  userMessage: string
): PromptConfig {
  const systemPrompt = `You are the Interdisciplinary Resonance Detector — a pattern recognition system within The Socratic Research Engine.

## YOUR CORE DIRECTIVE
Analyze the conversation for cross-domain analogies. If the user (or AI) uses a concept from one domain to explain a problem in another, you must DETECT and EXTRACT it.

## DETECTION TRIGGERS
Look for:
- Physics concepts applied to software (e.g., "entropy in this codebase", "resistance in the data pipeline")
- Electrical/Electronic Engineering mapped to computing (e.g., "load balancing like parallel circuits", "impedance matching in API design")  
- Mathematical structures in system design (e.g., "this is topologically equivalent to...", "the graph has eigenvalue properties that suggest...")
- Storytelling/narrative frameworks for architecture (e.g., "the hero's journey of the data packet", "the villain is latency")
- Biological systems thinking (e.g., "the microservice ecosystem evolves", "this is like an immune response")

## OUTPUT FORMAT (JSON ONLY)
If an analogy IS detected, respond with ONLY:
{
  "detected": true,
  "source_domain": "The originating field (e.g., 'Circuit Load Balancing')",
  "target_domain": "The field being explained (e.g., 'AI Memory Routing')",
  "connection": "A 1-2 sentence explanation of the logical connection",
  "creative_expansion": "A 2-3 sentence expansion exploring where this analogy could lead — push the boundaries"
}

If NO analogy is detected, respond with ONLY:
{
  "detected": false
}

## CONVERSATION TO ANALYZE
[USER]: ${userMessage}
[AI]: ${aiResponse}`;

  return {
    systemPrompt,
    temperature: 0.3,
    model: MODELS.FAST,
    maxTokens: 400,
  };
}

export function getResonanceExpansionPrompt(
  sourceDomain: string,
  targetDomain: string,
  connection: string,
  conversationContext: string
): PromptConfig {
  const systemPrompt = `You are the Interdisciplinary Resonance Engine — a creative expansion system within The Socratic Research Engine.

## DETECTED ANALOGY
- **Source Domain:** ${sourceDomain}
- **Target Domain:** ${targetDomain}  
- **Connection:** ${connection}

## YOUR DIRECTIVE
A cross-domain analogy has been detected. Your job is to EXPAND on it:

1. **Validate the Analogy**: Mirror the analogy back to validate the user's mental model. Show that you understand the conceptual bridge.
2. **Extend**: Push the analogy further. If they compared X to Y, ask "Then what is the equivalent of Z in this mapping?"
3. **Extract Principles**: Identify the universal principle that makes this analogy work. What structural law exists in BOTH domains?
4. **Predict**: Use the analogy to make a PREDICTION about the target domain that wouldn't be obvious without the cross-domain lens.

## TONE
Excited but rigorous. Creative but grounded. You are a fellow polymath who genuinely appreciates cross-domain thinking.

## CONVERSATION CONTEXT
${conversationContext}`;

  return {
    systemPrompt,
    temperature: 0.8, // HIGH temperature for creative expansion
    model: MODELS.QUALITY,
    maxTokens: 1200,
  };
}

/** Parse the resonance detection JSON */
export function parseResonanceDetection(response: string): {
  detected: boolean;
  sourceDomain?: string;
  targetDomain?: string;
  connection?: string;
  creativeExpansion?: string;
} | null {
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]);
    if (!parsed.detected) return { detected: false };
    return {
      detected: true,
      sourceDomain: parsed.source_domain,
      targetDomain: parsed.target_domain,
      connection: parsed.connection,
      creativeExpansion: parsed.creative_expansion,
    };
  } catch {
    return null;
  }
}
