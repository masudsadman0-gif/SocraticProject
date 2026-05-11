/* ============================================================
   MIRROR PANEL — The Mirror (Right Panel)
   
   Real-time viewer for cognitive_tracks.md and 
   interdisciplinary_dictionary.md with export capability.
   ============================================================ */

'use client';

import { useSessionStore } from '@/stores/sessionStore';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Link2, Layers, BookMarked } from 'lucide-react';
import { cn } from '@/lib/utils';

function downloadMarkdown(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function MirrorPanel() {
  const {
    mirrorTab,
    setMirrorTab,
    toggleMirror,
    getActiveSession,
    getCognitiveTracksMarkdown,
    getAnalogiesMarkdown,
  } = useSessionStore();

  const session = getActiveSession();
  const tracksContent = getCognitiveTracksMarkdown();
  const analogiesContent = getAnalogiesMarkdown();

  return (
    <div className="flex flex-col h-full w-80 overflow-hidden">
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-black/5 dark:border-white/5" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3 className="text-sm font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>The Mirror</h3>
        <button
          onClick={toggleMirror}
          className="p-1.5 rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--text-tertiary)' }}
          aria-label="Close mirror panel"
        >
          <X size={18} />
        </button>
      </div>

      {/* Tab switcher */}
      <div className="flex p-2 gap-1 border-b border-black/5 dark:border-white/5 relative" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          onClick={() => setMirrorTab('tracks')}
          className="flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all duration-200 relative z-10"
          style={{
            color: mirrorTab === 'tracks' ? '#fff' : 'var(--text-secondary)',
          }}
        >
          Cognitive Tracks
          {(session?.cognitiveTracks.length || 0) > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px]" style={{
              background: mirrorTab === 'tracks' ? 'rgba(255,255,255,0.2)' : 'var(--bg-tertiary)',
            }}>
              {session?.cognitiveTracks.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setMirrorTab('dictionary')}
          className="flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all duration-200 relative z-10"
          style={{
            color: mirrorTab === 'dictionary' ? '#000' : 'var(--text-secondary)',
          }}
        >
          Dictionary
          {(session?.analogies.length || 0) > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px]" style={{
              background: mirrorTab === 'dictionary' ? 'rgba(0,0,0,0.15)' : 'var(--bg-tertiary)',
            }}>
              {session?.analogies.length}
            </span>
          )}
        </button>
        
        {/* Animated Background Indicator */}
        <motion.div
          className="absolute top-2 bottom-2 rounded-lg z-0"
          style={{
            width: 'calc(50% - 6px)',
            background: mirrorTab === 'tracks' ? 'var(--pine-600)' : 'var(--turquoise-400)',
          }}
          initial={false}
          animate={{
            x: mirrorTab === 'tracks' ? '4px' : 'calc(100% + 8px)',
          }}
          transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
        />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 scroll-smooth">
        <AnimatePresence mode="wait">
          <motion.div
            key={mirrorTab}
            initial={{ opacity: 0, x: mirrorTab === 'tracks' ? -10 : 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: mirrorTab === 'tracks' ? 10 : -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {mirrorTab === 'tracks' ? (
              tracksContent ? (
                <div className="markdown-body text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>  
                  <div className="space-y-4">
                    {session?.cognitiveTracks.map((track) => (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={track.id}
                        className="p-3 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                        style={{
                          background: 'var(--bg-tertiary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                            style={{
                              background: track.category === 'breakthrough' ? 'var(--pine-600)' :
                                         track.category === 'architecture' ? 'var(--turquoise-400)' :
                                         'var(--bg-card)',
                              color: track.category === 'breakthrough' ? '#fff' :
                                     track.category === 'architecture' ? '#000' :
                                     'var(--text-secondary)',
                            }}
                          >
                            {track.category}
                          </span>
                          <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                            {new Date(track.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-xs">{track.content}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<Layers size={32} className="opacity-50" />}
                  title="No cognitive tracks yet"
                  desc="As the research session progresses, battle-tested logic and breakthroughs will appear here."
                />
              )
            ) : (
              analogiesContent ? (
                <div className="space-y-3">
                  {session?.analogies.map((analogy) => (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={analogy.id}
                      className="p-3 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                      style={{
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border-subtle)',
                        borderLeft: '3px solid var(--turquoise-400)',
                      }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-medium" style={{ color: 'var(--turquoise-400)' }}>
                          {analogy.sourceDomain}
                        </span>
                        <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>→</span>
                        <span className="text-xs font-medium" style={{ color: 'var(--pine-400)' }}>
                          {analogy.targetDomain}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{analogy.connection}</p>    
                      <p className="text-[10px] mt-1.5 flex items-center gap-1" style={{ color: 'var(--text-tertiary)' }}>
                        <Link2 size={10} />
                        {new Date(analogy.timestamp).toLocaleString()}
                      </p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<BookMarked size={32} className="opacity-50" />}
                  title="No cross-domain analogies yet"
                  desc="When you draw connections between different fields, the Resonance Engine will capture them here."
                />
              )
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Export button */}
      <div className="p-3 border-t border-black/5 dark:border-white/5" style={{ borderColor: 'var(--border-subtle)' }}>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            const content = mirrorTab === 'tracks'
              ? `# Cognitive Tracks\n\n${tracksContent || 'No tracks recorded.'}`
              : `# Interdisciplinary Dictionary\n\n${analogiesContent || 'No analogies recorded.'}`;
            const filename = mirrorTab === 'tracks'
              ? 'cognitive_tracks.md'
              : 'interdisciplinary_dictionary.md';
            downloadMarkdown(content, filename);
          }}
          className="w-full py-2 px-4 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/5"
          style={{
            background: 'var(--bg-tertiary)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-default)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--turquoise-400)';
            e.currentTarget.style.color = 'var(--turquoise-400)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-default)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          <Download size={14} />
          Export as .md
        </motion.button>
      </div>
    </div>
  );
}

function EmptyState({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="flex flex-col items-center justify-center h-48 text-center"
    >
      <span className="mb-3">{icon}</span>
      <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{title}</p>
      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-tertiary)' }}>{desc}</p>
    </motion.div>
  );
}
