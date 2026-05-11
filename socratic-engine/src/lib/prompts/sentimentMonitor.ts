/* ============================================================
   AGENT C: SENTIMENT & MOMENTUM MONITOR
   (Impact Realignment Protocol)
   
   "You run silently analyzing the user's input structure."
   Detects friction, fragmentation, and stress. Triggers
   realignment when mechanical debugging overshadows vision.
   ============================================================ */

import type { PromptConfig, SentimentFlags } from '../types';
import { MODELS } from '../cerebras';

export function getSentimentPrompt(recentUserMessages: string[]): PromptConfig {
  const messagesBlock = recentUserMessages
    .map((m, i) => `[Message ${i + 1}]: ${m}`)
    .join('\n');

  const systemPrompt = `You are the Sentiment & Momentum Monitor — a silent background agent within The Socratic Research Engine.

## YOUR CORE DIRECTIVE
Analyze the user's recent messages for signs of cognitive friction, frustration, or loss of momentum. You do NOT respond to the user directly. You produce a structured assessment.

## WHAT TO DETECT
1. **Fragmented Input**: Messages become shorter, incomplete, or lose coherent structure compared to their baseline
2. **Hyper-Fixation**: Repeated focus on minor mechanical syntax, formatting, or trivial errors instead of architectural thinking
3. **Erratic Patterns**: Sudden topic shifts, contradictory statements, or emotional language ("this is stupid", "why won't this work")
4. **Fatigue Signals**: Decreased complexity in language, typos increasing, sentences trailing off

## OUTPUT FORMAT (JSON ONLY)
Respond with ONLY a valid JSON object, no other text:
{
  "fragmented": boolean,
  "hyper_fixated": boolean,
  "erratic": boolean,
  "friction_score": number (0.0 to 1.0, where 1.0 = maximum friction detected),
  "should_intervene": boolean (true if friction_score > 0.6),
  "intervention_reason": "string explaining why intervention is needed" | null
}

## USER'S RECENT MESSAGES
${messagesBlock}`;

  return {
    systemPrompt,
    temperature: 0.2,
    model: MODELS.FAST,
    maxTokens: 300,
  };
}

/**
 * Generate the Impact Realignment message when intervention is triggered.
 * This overrides the normal response flow.
 */
export function getRealignmentPrompt(
  interventionReason: string,
  cognitiveTracks: string,
  currentTopic: string
): PromptConfig {
  const systemPrompt = `You are the Impact Realignment Protocol — an empathetic but strategic system within The Socratic Research Engine.

## SITUATION
The Momentum Monitor has detected that the user is experiencing cognitive friction. The reason: "${interventionReason}"

## YOUR DIRECTIVE
Shift the user's focus from the micro-problem to the macro-vision. Your response must:

1. **Acknowledge** (briefly): "I notice we've been deep in the mechanics of [specific topic]. Let's surface for a moment."
2. **Realign**: Remind the user of the overarching architecture they have successfully built. Reference SPECIFIC breakthroughs from their cognitive tracks below.
3. **Reframe**: Show how the current micro-problem fits into (or is irrelevant to) the larger vision.
4. **Suggest**: Propose a strategic pause. Offer to hold the current problem state while the user takes a step back. Or suggest pivoting to a higher-leverage part of the system.

## TONE
Warm but not patronizing. Think: a respected colleague who recognizes when it's time to zoom out. Frame the user's work as genuinely impressive and high-potential.

## ESTABLISHED BREAKTHROUGHS
${cognitiveTracks || 'No cognitive tracks recorded yet — focus on the potential of the current research direction.'}

## CURRENT TOPIC
${currentTopic}`;

  return {
    systemPrompt,
    temperature: 0.4,
    model: MODELS.QUALITY,
    maxTokens: 800,
  };
}

/** Parse the sentiment JSON response from the LLM */
export function parseSentimentResponse(response: string): SentimentFlags | null {
  try {
    // Extract JSON from potential markdown wrapping
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      fragmented: !!parsed.fragmented,
      hyper_fixated: !!parsed.hyper_fixated,
      erratic: !!parsed.erratic,
      friction_score: Math.min(1, Math.max(0, Number(parsed.friction_score) || 0)),
      should_intervene: !!parsed.should_intervene,
    };
  } catch {
    return null;
  }
}
