/* ============================================================
   APP SHELL — Responsive 3-Panel Layout
   Sidebar (Blueprint) | Arena (Center) | Mirror (Right)
   ============================================================ */

'use client';

import { useEffect } from 'react';
import { useSessionStore } from '@/stores/sessionStore';
import Sidebar from './Sidebar';
import Arena from './Arena';
import MirrorPanel from './MirrorPanel';
import { motion, AnimatePresence } from 'framer-motion';

export default function AppShell() {
  const {
    sidebarOpen,
    mirrorOpen,
    isDark,
    hydrate,
    toggleSidebar,
    toggleMirror,
  } = useSessionStore();

  // Hydrate from localStorage on mount
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Apply dark class to html
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  return (
    <div className="flex h-[100dvh] overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Mobile overlay */}
      <AnimatePresence>
        {(sidebarOpen || mirrorOpen) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-30 md:hidden backdrop-blur-sm"
            style={{ background: 'var(--bg-overlay)' }}
            onClick={() => {
              if (sidebarOpen) toggleSidebar();
              if (mirrorOpen) toggleMirror();
            }}
          />
        )}
      </AnimatePresence>

      {/* Sidebar (The Blueprint) */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, x: '-100%' }}
            animate={{ width: 288, x: 0 }}
            exit={{ width: 0, x: '-100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
            className="fixed md:relative z-40 h-full shadow-2xl md:shadow-none glass-panel"
            style={{ borderLeft: 'none', borderTop: 'none', borderBottom: 'none' }}
          >
            <div className="w-72 h-full overflow-hidden">
              <Sidebar />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Arena (Center Stage) */}
      <main className="flex-1 flex flex-col min-w-0 relative bg-transparent z-10">
        <Arena />
      </main>

      {/* Mirror Panel (The Mirror) */}
      <AnimatePresence initial={false}>
        {mirrorOpen && (
          <motion.aside
            initial={{ width: 0, x: '100%' }}
            animate={{ width: 320, x: 0 }}
            exit={{ width: 0, x: '100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
            className="fixed right-0 md:relative z-40 h-full shadow-2xl md:shadow-none glass-panel"
            style={{ borderRight: 'none', borderTop: 'none', borderBottom: 'none' }}
          >
            <div className="w-80 h-full overflow-hidden">
              <MirrorPanel />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
