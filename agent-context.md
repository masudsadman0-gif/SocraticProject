# Agent Context Snapshot
**Last Updated:** 2026-05-08 09:28:54 UTC+6
**Last Ledger Entry:** 2026-05-08 09:28:54 UTC+6
**Current Branch:** main
**Active Environment:** local (localhost:3000)
**Known Blockers:** None
**Next Recommended Task:** Configure Vercel deployment and test one-click deploy from GitHub. Or: Mobile responsiveness testing.

## Project Overview
**Name:** The Socratic Research Engine
**Stack:** Next.js 16.2.4 App Router, TypeScript, Tailwind CSS v4, Cerebras AI API (`llama3.1-8b`)
**Purpose:** Multi-agent HITL sparring partner for research ideation
**Key Constraint:** Cerebras free tier — 1M tokens/day, 8,192 token context window, 30 RPM

## File Inventory
### Project Root
- `ledger.md` — Project ledger (1 entry)
- `plan.md` — Project plan (12 completed, 5 active)
- `agent-context.md` — This file

### Application (`socratic-engine/`)
- `src/app/globals.css` — Design system (Organic Minimalism)
- `src/app/layout.tsx` — Root layout with fonts + metadata
- `src/app/page.tsx` — Main page
- `src/app/api/chat/route.ts` — Streaming SSE API endpoint
- `src/lib/types.ts` — TypeScript types
- `src/lib/cerebras.ts` — Cerebras client singleton
- `src/lib/tokenTracker.ts` — Token budget enforcement
- `src/lib/summarizer.ts` — Context compression
- `src/lib/langgraph.ts` — Unified cyclic agent orchestration pipeline (LangGraph)
- `src/lib/prompts/` — 6 prompt templates (prototyper, interrogator, sentimentMonitor, resonanceEngine, synthesizer, router)
- `src/stores/sessionStore.ts` — Zustand state store
- `src/hooks/useChat.ts` — Chat management hook
- `src/components/layout/` — 4 layout components (AppShell, Sidebar, Arena, MirrorPanel)
- `public/manifest.json` — PWA manifest
- `.env.local` — API key (gitignored)
- `.env.example` — Template for collaborators

## Architecture Decisions
1. All agents use `llama3.1-8b` for model reliability (availability rotates on free tier)
2. Context compression via sliding window (4 recent messages) + summarization of older messages
3. Sessions persist to localStorage with export-to-markdown
4. Agent pipeline: Cyclic LangGraph [Retrieve|Router|Sentiment] → [Prototyper|Interrogator|Synthesizer|Realign] → Resonance
5. Sentiment Monitor + Router run parallel in the LangGraph "Gather" phase
6. Build is clean: zero TS errors, zero warnings
