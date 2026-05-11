/* ============================================================
   useCodeExecution Hook
   
   Manages code execution state and API calls.
   Supports running extracted code blocks from AI responses.
   ============================================================ */

'use client';

import { useState, useCallback } from 'react';

export interface ExecutionState {
  id: string;
  code: string;
  language: string;
  status: 'idle' | 'running' | 'success' | 'error';
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTimeMs: number;
  truncated: boolean;
}

export function useCodeExecution() {
  const [executions, setExecutions] = useState<Map<string, ExecutionState>>(new Map());

  const executeCode = useCallback(async (code: string, language: string, blockId: string) => {
    // Set running state
    setExecutions(prev => {
      const next = new Map(prev);
      next.set(blockId, {
        id: blockId,
        code,
        language,
        status: 'running',
        stdout: '',
        stderr: '',
        exitCode: -1,
        executionTimeMs: 0,
        truncated: false,
      });
      return next;
    });

    try {
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
      });

      if (!response.ok) {
        throw new Error(`Execution failed: ${response.status}`);
      }

      const result = await response.json();

      setExecutions(prev => {
        const next = new Map(prev);
        next.set(blockId, {
          id: blockId,
          code,
          language: result.language || language,
          status: result.exitCode === 0 ? 'success' : 'error',
          stdout: result.stdout || '',
          stderr: result.stderr || '',
          exitCode: result.exitCode,
          executionTimeMs: result.executionTimeMs,
          truncated: result.truncated,
        });
        return next;
      });
    } catch (error) {
      setExecutions(prev => {
        const next = new Map(prev);
        next.set(blockId, {
          id: blockId,
          code,
          language,
          status: 'error',
          stdout: '',
          stderr: error instanceof Error ? error.message : 'Unknown execution error',
          exitCode: 1,
          executionTimeMs: 0,
          truncated: false,
        });
        return next;
      });
    }
  }, []);

  const getExecution = useCallback((blockId: string): ExecutionState | undefined => {
    return executions.get(blockId);
  }, [executions]);

  const clearExecution = useCallback((blockId: string) => {
    setExecutions(prev => {
      const next = new Map(prev);
      next.delete(blockId);
      return next;
    });
  }, []);

  return { executeCode, getExecution, clearExecution, executions };
}
