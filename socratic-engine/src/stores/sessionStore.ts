/* ============================================================
   SESSION STORE (Zustand)
   
   Client-side state management for sessions, messages,
   cognitive tracks, analogies, and UI state.
   Persisted to localStorage.
   ============================================================ */

'use client';

import { create } from 'zustand';
import type { Message, Session, CognitiveTrackEntry, AnalogyEntry, TokenBudget, AgentType, MessageCardVariant } from '@/lib/types';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface SessionStore {
  // --- Sessions ---
  sessions: Session[];
  activeSessionId: string | null;
  getActiveSession: () => Session | null;
  createSession: (title?: string) => string;
  switchSession: (id: string) => void;
  deleteSession: (id: string) => void;
  updateSessionTitle: (id: string, title: string) => void;

  // --- Messages ---
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => string;
  updateMessageContent: (id: string, content: string) => void;
  updateMessageMetadata: (id: string, agent: AgentType, variant: MessageCardVariant) => void;
  getRecentUserMessages: (count?: number) => string[];

  // --- Cognitive Tracks ---
  addCognitiveTrack: (entry: Omit<CognitiveTrackEntry, 'id' | 'timestamp'>) => void;
  updateCognitiveTracks: (markdown: string) => void;
  getCognitiveTracksMarkdown: () => string;

  // --- Analogies ---
  addAnalogy: (entry: AnalogyEntry) => void;
  getAnalogiesMarkdown: () => string;

  // --- Token Budget ---
  tokenBudget: TokenBudget | null;
  setTokenBudget: (budget: TokenBudget) => void;

  // --- UI State ---
  sidebarOpen: boolean;
  mirrorOpen: boolean;
  mirrorTab: 'tracks' | 'dictionary';
  isDark: boolean;
  toggleSidebar: () => void;
  toggleMirror: () => void;
  setMirrorTab: (tab: 'tracks' | 'dictionary') => void;
  toggleTheme: () => void;
  setDark: (dark: boolean) => void;

  // --- Streaming ---
  isStreaming: boolean;
  streamingMessageId: string | null;
  setStreaming: (streaming: boolean, messageId?: string | null) => void;

  // --- Persistence ---
  hydrate: () => void;
  persist: () => void;
}

const STORAGE_KEY = 'socratic-engine-state';

export const useSessionStore = create<SessionStore>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  tokenBudget: null,
  sidebarOpen: true,
  mirrorOpen: false,
  mirrorTab: 'tracks',
  isDark: true,
  isStreaming: false,
  streamingMessageId: null,

  getActiveSession: () => {
    const { sessions, activeSessionId } = get();
    return sessions.find((s) => s.id === activeSessionId) || null;
  },

  createSession: (title?: string) => {
    const id = generateId();
    const session: Session = {
      id,
      title: title || `Research Session ${get().sessions.length + 1}`,
      messages: [],
      cognitiveTracks: [],
      analogies: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    set((state) => ({
      sessions: [session, ...state.sessions],
      activeSessionId: id,
    }));
    get().persist();
    return id;
  },

  switchSession: (id) => {
    set({ activeSessionId: id });
    get().persist();
  },

  deleteSession: (id) => {
    set((state) => {
      const filtered = state.sessions.filter((s) => s.id !== id);
      const newActiveId =
        state.activeSessionId === id
          ? filtered[0]?.id || null
          : state.activeSessionId;
      return { sessions: filtered, activeSessionId: newActiveId };
    });
    get().persist();
  },

  updateSessionTitle: (id, title) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === id ? { ...s, title, updatedAt: Date.now() } : s
      ),
    }));
    get().persist();
  },

  addMessage: (message) => {
    const id = generateId();
    const fullMessage: Message = {
      ...message,
      id,
      timestamp: Date.now(),
    };
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === state.activeSessionId
          ? { ...s, messages: [...s.messages, fullMessage], updatedAt: Date.now() }
          : s
      ),
    }));
    get().persist();
    return id;
  },

  updateMessageContent: (id, content) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === state.activeSessionId
          ? {
              ...s,
              messages: s.messages.map((m) =>
                m.id === id ? { ...m, content: m.content + content } : m
              ),
              updatedAt: Date.now(),
            }
          : s
      ),
    }));
  },

  updateMessageMetadata: (id, agent, variant) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === state.activeSessionId
          ? {
              ...s,
              messages: s.messages.map((m) =>
                m.id === id ? { ...m, agent, variant } : m
              ),
              updatedAt: Date.now(),
            }
          : s
      ),
    }));
  },

  getRecentUserMessages: (count = 5) => {
    const session = get().getActiveSession();
    if (!session) return [];
    return session.messages
      .filter((m) => m.role === 'user')
      .slice(-count)
      .map((m) => m.content);
  },

  addCognitiveTrack: (entry) => {
    const fullEntry: CognitiveTrackEntry = {
      ...entry,
      id: generateId(),
      timestamp: Date.now(),
    };
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === state.activeSessionId
          ? { ...s, cognitiveTracks: [...s.cognitiveTracks, fullEntry], updatedAt: Date.now() }
          : s
      ),
    }));
    get().persist();
  },

  updateCognitiveTracks: (markdown) => {
    const entry: CognitiveTrackEntry = {
      id: generateId(),
      title: 'Session Synthesis',
      content: markdown,
      category: 'insight',
      timestamp: Date.now(),
    };
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === state.activeSessionId
          ? { ...s, cognitiveTracks: [...s.cognitiveTracks, entry], updatedAt: Date.now() }
          : s
      ),
    }));
    get().persist();
  },

  getCognitiveTracksMarkdown: () => {
    const session = get().getActiveSession();
    if (!session || session.cognitiveTracks.length === 0) return '';
    return session.cognitiveTracks.map((t) => t.content).join('\n\n---\n\n');
  },

  addAnalogy: (entry) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === state.activeSessionId
          ? { ...s, analogies: [...s.analogies, entry], updatedAt: Date.now() }
          : s
      ),
    }));
    get().persist();
  },

  getAnalogiesMarkdown: () => {
    const session = get().getActiveSession();
    if (!session || session.analogies.length === 0) return '';
    return session.analogies
      .map(
        (a) =>
          `### ${a.sourceDomain} → ${a.targetDomain}\n**Connection:** ${a.connection}\n**Recorded:** ${new Date(a.timestamp).toLocaleString()}`
      )
      .join('\n\n---\n\n');
  },

  setTokenBudget: (budget) => set({ tokenBudget: budget }),

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  toggleMirror: () => set((s) => ({ mirrorOpen: !s.mirrorOpen })),
  setMirrorTab: (tab) => set({ mirrorTab: tab }),
  toggleTheme: () => {
    set((s) => ({ isDark: !s.isDark }));
    get().persist();
  },
  setDark: (dark) => set({ isDark: dark }),

  setStreaming: (streaming, messageId = null) =>
    set({ isStreaming: streaming, streamingMessageId: messageId }),

  hydrate: () => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        set({
          sessions: parsed.sessions || [],
          activeSessionId: parsed.activeSessionId || null,
          isDark: parsed.isDark ?? true,
        });
      }
    } catch {
      // Corrupted localStorage — start fresh
    }
  },

  persist: () => {
    if (typeof window === 'undefined') return;
    try {
      const { sessions, activeSessionId, isDark } = get();
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ sessions, activeSessionId, isDark })
      );
    } catch {
      // localStorage full or unavailable
    }
  },
}));
