/* ============================================================
   ARENA — Center Stage with Code Execution
   ============================================================ */
'use client';
import { useRef, useEffect, useState, useCallback } from 'react';
import { useSessionStore } from '@/stores/sessionStore';
import { useChat } from '@/hooks/useChat';
import { useCodeExecution, type ExecutionState } from '@/hooks/useCodeExecution';
import type { Message } from '@/lib/types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot, Play, Sparkles, Scale, Send, Paperclip, Check, X, FileText,
  Terminal, Lightbulb, Combine, Menu, Eye
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import TextareaAutosize from 'react-textarea-autosize';
import { cn } from '@/lib/utils';
import { Simulation } from './Simulation';

function AgentBadge({ variant }: { variant: string }) {
  const configs: Record<string, { label: string; fg: string; glow: string; icon: React.ReactNode }> = {
    execution: { label: 'Empirical Sandbox', fg: 'var(--accent)', glow: '0 0 10px rgba(192,192,192,0.4)', icon: <Terminal size={12}/> },
    visualization: { label: 'Dynamic Visualizer', fg: 'var(--accent-secondary)', glow: '0 0 10px rgba(0,255,65,0.4)', icon: <Eye size={12}/> },
    interrogation: { label: 'Socratic Interrogator', fg: 'var(--accent)', glow: '0 0 10px rgba(192,192,192,0.4)', icon: <Scale size={12}/> },
    resonance: { label: 'Resonance Engine', fg: 'var(--accent-secondary)', glow: '0 0 10px rgba(0,255,65,0.4)', icon: <Sparkles size={12}/> },
    sentiment: { label: 'Impact Realignment', fg: '#ffaa00', glow: '0 0 10px rgba(255,170,0,0.4)', icon: <Combine size={12}/> }, 
    synthesis: { label: 'Session Synthesis', fg: 'var(--accent)', glow: '0 0 10px rgba(192,192,192,0.4)', icon: <Lightbulb size={12}/> },
    system: { label: 'System', fg: 'var(--text-tertiary)', glow: 'none', icon: <Bot size={12}/> }, 
  };
  const config = configs[variant] || configs.system;
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest"
      style={{ color: config.fg, textShadow: config.glow, opacity: 0.9 }}>
      {config.icon}{config.label}
    </span>
  );
}

function TerminalOutput({ exec }: { exec: ExecutionState }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="terminal-card mt-3 mb-1"
    >
      <div className="terminal-header">
        <div className="terminal-dots"><span/><span/><span/></div>
        <span style={{ color: '#8B949E', fontSize: '11px', fontFamily: 'var(--font-mono)', flex: 1, textAlign: 'center' }}>
          {exec.language} execution
        </span>
        <div className={cn("exec-status", exec.status)}>
          {exec.status === 'running' && <><span className="animate-exec-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--exec-glow)', display: 'inline-block' }}/> Running...</>}
          {exec.status === 'success' && <><Check size={12} className="text-green-400" /> Exit 0 · {exec.executionTimeMs}ms</>}
          {exec.status === 'error' && <><X size={12} className="text-red-400" /> Exit {exec.exitCode} · {exec.executionTimeMs}ms</>}
        </div>
      </div>
      <div className="terminal-body">
        {exec.status === 'running' && (
          <><span className="prompt">$ </span>Executing {exec.language}...<span className="terminal-cursor"/></>
        )}
        {exec.stdout && <div className="stdout">{exec.stdout}</div>}
        {exec.stderr && <div className="stderr">{exec.stderr}</div>}
        {exec.status === 'success' && !exec.stdout && <div className="info">(No output)</div>}
      </div>
    </motion.div>
  );
}

function MessageCard({ message, isStreaming, onRunCode, executions }: {
  message: Message; isStreaming: boolean;
  onRunCode: (code: string, lang: string, id: string) => void;
  executions: Map<string, ExecutionState>;
}) {
  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-end mb-8"
      >
        <div className="max-w-[80%] md:max-w-[60%] px-5 py-3.5 rounded-2xl rounded-br-md glass-panel">
          <p className="text-sm font-medium leading-relaxed" style={{ color: 'var(--text-primary)' }}>{message.content}</p>
          <p className="text-[10px] mt-2 flex justify-end tracking-wider opacity-50" style={{ color: 'var(--accent)' }}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}        
          </p>
        </div>
      </motion.div>
    );
  }

  const execEntries = Array.from(executions.entries());

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-12"
    >
      <div className="w-full">
        <div className="flex items-center justify-between mb-4 px-2">
          <AgentBadge variant={message.variant} />
          <span className="text-[10px] tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}        
          </span>
        </div>
        <div className="px-5 py-4">
          {message.content ? (
            <div className="markdown-body text-sm leading-relaxed"><ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
              components={{
                // @ts-expect-error type override
                code({inline, className, children, ...props}) {
                  const match = /language-(\w+)/.exec(className || '');
                  const lang = match ? match[1] : '';
                  if (!inline && lang === 'visualization') {
                    return <Simulation code={String(children)} />;
                  }
                  if (!inline && match) {
                    const id = `codeblock-${Math.random().toString(36).slice(2, 9)}`;
                    const codeString = String(children).replace(/\n$/, '');

                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    const { ref, ...rest } = props as React.HTMLAttributes<HTMLPreElement> & { ref?: unknown };

                    return (
                      <div className="code-block-wrapper" data-lang={lang} data-block-id={id}>
                        <div className="code-block-header">
                          <span className="code-lang">{lang}</span>
                          <button
                            className="run-code-btn"
                            onClick={() => onRunCode(codeString, lang, id)}
                          >
                            <Play size={12} className="mr-1 inline" /> Run
                          </button>
                        </div>
                        <pre className={className} {...rest}>
                          <code>{children}</code>
                        </pre>
                      </div>
                    );
                  }
                  return <code className={className} {...props}>{children}</code>;
                }
              }}
            >
              {message.content}
            </ReactMarkdown></div>
          ) : isStreaming ? (
            <div className="flex items-center gap-2.5 py-3">
              <div className="flex gap-1.5">
                {[0, 0.2, 0.4].map((d, i) => (
                  <motion.span
                    key={i}
                    className="w-2 h-2 rounded-full"
                    style={{ background: 'var(--turquoise-400)' }}
                    animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }}
                    transition={{ repeat: Infinity, duration: 1.2, delay: d }}
                  />
                ))}
              </div>
              <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Processing through agent pipeline...</span>
            </div>
          ) : null}
          {execEntries.map(([id, exec]) => <TerminalOutput key={id} exec={exec} />)}
        </div>
      </div>
    </motion.div>
  );
}

function WelcomeScreen() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="max-w-xl text-center"
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
          className="w-20 h-20 rounded-2xl mx-auto mb-8 flex items-center justify-center glass-panel shadow-[0_0_30px_rgba(192,192,192,0.2)]"    
        >
          <Bot size={36} className="text-[var(--accent)]" strokeWidth={1.5} />
        </motion.div>
        <h2 className="text-4xl font-bold mb-6 tracking-wide gradient-text text-glow">        
          SYSTEM SECURE
        </h2>
        <p className="text-lg leading-relaxed mx-auto" style={{ color: 'var(--text-secondary)' }}>
          Terminal access granted. <br/>
          Initialize your inquiry to begin empirical analysis.
        </p>
      </motion.div>
    </div>
  );
}

export default function Arena() {
  const { getActiveSession, isStreaming, streamingMessageId, toggleSidebar, sidebarOpen } = useSessionStore();  
  const { sendMessage } = useChat();
  const { executeCode, executions } = useCodeExecution();
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const session = getActiveSession();
  const messages = session?.messages || [];

  const lastMessageContent = messages[messages.length - 1]?.content;

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length, lastMessageContent]);

  const handleRunCode = useCallback((code: string, lang: string, blockId: string) => {
    executeCode(code, lang, blockId);
  }, [executeCode]);

  const handleSend = () => {
    if ((input.trim() || attachedFile) && !isStreaming) {
      sendMessage(input, attachedFile);
      setInput('');
      setAttachedFile(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setAttachedFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex flex-col h-full relative">
      <div className="ambient-mesh" />

      <header className="flex items-center justify-between px-4 py-3 shrink-0 relative z-10 glass"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="flex items-center gap-3">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1.5 rounded-md transition-colors" style={{ color: 'var(--text-tertiary)' }}>   
              <Menu size={18} />
            </button>
          )}
          <h2 className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {session?.title || 'The Socratic Research Engine'}
          </h2>
        </div>
        {session && (
          <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>       
            <span>{messages.length} exchanges</span>
          </div>
        )}
      </header>

      {messages.length === 0 ? <WelcomeScreen /> : (
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 md:px-8 lg:px-16 relative z-10 scroll-smooth">
          <AnimatePresence>
            {messages.map(msg => (
              <MessageCard key={msg.id} message={msg} isStreaming={isStreaming && msg.id === streamingMessageId}
                onRunCode={handleRunCode} executions={executions} />
            ))}
          </AnimatePresence>
        </div>
      )}

      <div className="shrink-0 p-4 pb-12 md:px-12 md:pb-16 lg:px-24 relative z-10">
        <div className="flex flex-col gap-2 rounded-xl px-4 py-3 transition-all duration-300 glass-panel">

          {attachedFile && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 self-start px-2 py-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <FileText size={14} />
              <span className="truncate max-w-[150px] font-medium">{attachedFile.name}</span>
              <button onClick={() => setAttachedFile(null)} className="hover:text-[var(--text-primary)] ml-1 transition-colors"><X size={14}/></button>
            </motion.div>
          )}

          <div className="flex items-end gap-3 w-full">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".txt,.md,.pdf,text/*" />
            <button type="button" className="shrink-0 p-2 transition-colors hover:text-[var(--text-primary)]"
              onClick={() => fileInputRef.current?.click()}
              style={{ color: 'var(--text-tertiary)' }}>
              <Paperclip size={20} strokeWidth={1.5} />
            </button>

              <TextareaAutosize
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Initialize command sequence..."
              className="flex-1 resize-none bg-transparent text-sm outline-none py-2 placeholder-[var(--text-tertiary)] font-mono"
              style={{ color: 'var(--text-primary)' }}
              minRows={1}
              maxRows={8}
              disabled={isStreaming}
            />
            <button onClick={handleSend} disabled={(!input.trim() && !attachedFile) || isStreaming}
              className="shrink-0 p-2.5 rounded-md transition-all duration-300 disabled:opacity-30"
              style={{ 
                background: (input.trim() || attachedFile) ? 'var(--accent)' : 'transparent',
                color: (input.trim() || attachedFile) ? '#000' : 'var(--text-tertiary)',
                boxShadow: (input.trim() || attachedFile) ? '0 0 15px rgba(192,192,192,0.4)' : 'none'
              }}>
              {isStreaming ? (
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}>
                  <Sparkles size={18} strokeWidth={1.5} />
                </motion.div>
              ) : (
                <Send size={18} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
