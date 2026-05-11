/* ============================================================
   SIDEBAR — The Blueprint Panel
   Session history, token meter, file tree.
   ============================================================ */

'use client';

import { useSessionStore } from '@/stores/sessionStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, FileText, BookOpen, MessageSquare, Trash2, Sun, Moon, PanelRight, X 
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Sidebar() {
  const {
    sessions,
    activeSessionId,
    tokenBudget,
    isDark,
    createSession,
    switchSession,
    deleteSession,
    toggleSidebar,
    toggleTheme,
    toggleMirror,
    mirrorOpen,
  } = useSessionStore();

  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="flex flex-col h-full w-72 overflow-hidden">
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-black/5 dark:border-white/5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-serif italic"
            style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)' }}
          >
            S
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>Socratic</h1>        
            <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Research Engine</p>
          </div>
        </div>
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-md transition-colors md:hidden hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--text-tertiary)' }}
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
      </div>

      {/* New Session Button */}
      <div className="p-3">
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => createSession()}
          className="w-full py-2.5 px-4 rounded-md text-sm transition-all duration-200 flex items-center justify-center gap-2"
          style={{
            background: 'var(--glass)',
            color: 'var(--text-primary)',
            border: '1px solid var(--accent)',
            boxShadow: '0 0 10px rgba(192,192,192,0.1)'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'var(--accent)';
            e.currentTarget.style.color = '#000';
            e.currentTarget.style.boxShadow = '0 0 20px rgba(192,192,192,0.4)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'var(--glass)';
            e.currentTarget.style.color = 'var(--text-primary)';
            e.currentTarget.style.boxShadow = '0 0 10px rgba(192,192,192,0.1)';
          }}
        >
          <Plus size={16} />
          New Research Session
        </motion.button>
      </div>

      {/* Token Meter */}
      <div className="px-3 pb-3">
        <div className="p-3 rounded-xl border border-white/10 glass-panel">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Daily Token Budget</span>
            <span className="text-xs font-mono tracking-tight text-glow" style={{ color: 'var(--accent)' }}>
              {tokenBudget ? `${((tokenBudget.used / 1000).toFixed(1))}K / 1M` : '0K / 1M'}
            </span>
          </div>
          <div className="w-full h-[4px] rounded-full overflow-hidden" style={{ background: 'var(--border-default)' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${tokenBudget?.percentUsed || 0}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="h-full rounded-full"
              style={{
                background: (tokenBudget?.percentUsed || 0) > 80
                  ? 'var(--accent-secondary)'
                  : 'var(--accent)',
                boxShadow: '0 0 10px var(--accent)'
              }}
            />
          </div>
        </div>
      </div>

      {/* Active Session Files */}
      {activeSession && (
        <div className="px-3 pb-3">
          <p className="text-xs font-bold tracking-wider mb-2 px-1" style={{ color: 'var(--text-tertiary)' }}>SESSION FILES</p>
          <div className="space-y-1">
            <button
              onClick={() => { if (!mirrorOpen) toggleMirror(); useSessionStore.getState().setMirrorTab('tracks'); }}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-colors hover:bg-black/5 dark:hover:bg-white/5"       
              style={{ color: 'var(--text-secondary)' }}
            >
              <FileText size={14} className="opacity-70" />
              cognitive_tracks.md
              {activeSession.cognitiveTracks.length > 0 && (
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-sm" style={{ background: 'var(--border-default)', color: 'var(--text-primary)' }}>
                  {activeSession.cognitiveTracks.length}
                </span>
              )}
            </button>
            <button
              onClick={() => { if (!mirrorOpen) toggleMirror(); useSessionStore.getState().setMirrorTab('dictionary'); }}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-colors hover:bg-black/5 dark:hover:bg-white/5"       
              style={{ color: 'var(--text-secondary)' }}
            >
              <BookOpen size={14} className="opacity-70" />
              interdisciplinary_dictionary.md
              {activeSession.analogies.length > 0 && (
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-sm" style={{ background: 'var(--border-default)', color: 'var(--text-primary)' }}>
                  {activeSession.analogies.length}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Session History */}
      <div className="flex-1 overflow-y-auto px-3">
        <p className="text-xs font-bold tracking-wider mb-2 px-1" style={{ color: 'var(--text-tertiary)' }}>SESSIONS</p>     
        <div className="space-y-1">
          <AnimatePresence>
            {sessions.map((session) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div
                  className={cn(
                    "group flex items-center gap-2 px-2 py-2 rounded-lg text-sm cursor-pointer transition-all duration-200",
                    session.id === activeSessionId ? "bg-black/5 dark:bg-white/5" : "hover:bg-black/5 dark:hover:bg-white/5"
                  )}
                  style={{
                    color: session.id === activeSessionId ? 'var(--text-primary)' : 'var(--text-secondary)',        
                  }}
                  onClick={() => switchSession(session.id)}
                >
                  <MessageSquare size={14} className="shrink-0 opacity-70" />
                  <span className="truncate text-xs flex-1 font-medium">{session.title}</span>
                  <span className="text-[10px] shrink-0 opacity-50">
                    {session.messages.length}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity hover:bg-red-500/10 hover:text-red-500"
                    aria-label="Delete session"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {sessions.length === 0 && (
            <p className="text-xs px-2 py-4 text-center opacity-50" style={{ color: 'var(--text-tertiary)' }}>
              No sessions yet.
            </p>
          )}
        </div>
      </div>

      {/* Footer Controls */}
      <div className="p-3 flex items-center gap-2 border-t border-black/5 dark:border-white/5" style={{ borderColor: 'var(--border-subtle)' }}>     
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--text-tertiary)' }}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button
          onClick={toggleMirror}
          className="p-2 rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/5"
          style={{
            color: mirrorOpen ? 'var(--text-primary)' : 'var(--text-tertiary)',
          }}
          aria-label="Toggle mirror panel"
        >
          <PanelRight size={16} />
        </button>
      </div>
    </div>
  );
}
