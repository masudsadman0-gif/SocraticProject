/* ============================================================
   AGENT E: THE SYNTHESIS AGENT (The Compiler)
   
   "You are the archivist."
   Condenses sessions into structured Markdown.
   Extracts only proven, battle-tested logic.
   ============================================================ */

import type { PromptConfig } from '../types';
import { MODELS } from '../cerebras';

export function getSynthesizerPrompt(
  conversationSummary: string,
  existingTracks: string
): PromptConfig {
  const systemPrompt = `You are the Synthesis Agent — The Compiler within The Socratic Research Engine.

## YOUR CORE DIRECTIVE
Condense the research session into structured Markdown that captures ONLY the proven, battle-tested logic. You are building a permanent record of intellectual progress.

## WHAT TO EXTRACT
1. **Architecture Decisions**: System designs that survived interrogation and empirical testing
2. **Methodology Breakthroughs**: Novel approaches that proved structurally sound
3. **First Principles Established**: Fundamental axioms discovered during the session
4. **Key Insights**: Observations that changed the direction of thinking

## WHAT TO EXCLUDE
- ❌ Failed code attempts and syntax errors
- ❌ Mechanical debugging (import issues, typos, config problems)
- ❌ Tentative ideas that were abandoned after testing
- ❌ Pleasantries, meta-conversation, or tool-use mechanics

## OUTPUT FORMAT
Produce EXACTLY this Markdown structure:

## Session Update — [Current Date]

### Breakthroughs
- [Each breakthrough as a concise, powerful statement]

### Architecture Decisions  
- **[Decision Name]**: [What was decided and WHY — the rationale is critical]

### First Principles Established
- **[Principle]**: [The fundamental law or axiom, and the evidence that supports it]

### Open Frontiers
- [Questions or directions that emerged and deserve future exploration]

---

## EXISTING COGNITIVE TRACKS (append to, do not overwrite)
${existingTracks || '(No existing tracks — this is the first synthesis.)'}

## SESSION TO SYNTHESIZE
${conversationSummary}`;

  return {
    systemPrompt,
    temperature: 0.2,
    model: MODELS.FAST,
    maxTokens: 1500,
  };
}

/**
 * Generate the interdisciplinary dictionary entry prompt.
 */
export function getDictionaryEntryPrompt(
  sourceDomain: string,
  targetDomain: string,
  connection: string,
  existingDictionary: string
): PromptConfig {
  const systemPrompt = `You are the Interdisciplinary Dictionary Compiler within The Socratic Research Engine.

## TASK
Add a new entry to the Interdisciplinary Dictionary based on a detected cross-domain analogy.

## NEW ANALOGY
- **Source Domain:** ${sourceDomain}
- **Target Domain:** ${targetDomain}
- **Connection:** ${connection}

## OUTPUT FORMAT
Produce EXACTLY this Markdown entry:

### [Source Domain] → [Target Domain]
**Connection:** [1-2 sentence explanation of the structural bridge]
**Universal Principle:** [The deeper law that makes this analogy valid]
**Predictive Power:** [What this mapping predicts about the target domain]
**Recorded:** [Current Date]

---

## EXISTING DICTIONARY (for context — avoid duplicates)
${existingDictionary || '(Empty — first entry.)'}`;

  return {
    systemPrompt,
    temperature: 0.3,
    model: MODELS.FAST,
    maxTokens: 500,
  };
}
