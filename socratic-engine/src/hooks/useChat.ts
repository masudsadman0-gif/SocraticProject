/* ============================================================
   useChat Hook
   Core chat state management — sends messages, processes
   SSE stream, updates store state.
   ============================================================ */

'use client';

import { useCallback } from 'react';
import { useSessionStore } from '@/stores/sessionStore';
import type { AgentType, MessageCardVariant } from '@/lib/types';

export function useChat() {
  const {
    getActiveSession,
    addMessage,
    updateMessageContent,
    updateMessageMetadata,
    setStreaming,
    isStreaming,
    addAnalogy,
    updateCognitiveTracks,
    setTokenBudget,
    createSession,
    activeSessionId,
  } = useSessionStore();

  const sendMessage = useCallback(
    async (content: string, file?: File | null) => {
      if (!content.trim() && !file) return;
      if (isStreaming) return;

      // Ensure we have an active session
      let sessionId = activeSessionId;
      if (!sessionId) {
        sessionId = createSession();
      }

      // Add user message
      addMessage({
        role: 'user',
        content: content.trim() + (file ? `\n\n[Attached File: ${file.name}]` : ''),
        agent: 'user',
        variant: 'user',
      });

      // Prepare history for API
      const session = getActiveSession();
      const history = (session?.messages || []).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Create placeholder assistant message
      const assistantMsgId = addMessage({
        role: 'assistant',
        content: '',
        agent: 'interrogator' as AgentType,
        variant: 'interrogation' as MessageCardVariant,
      });

      setStreaming(true, assistantMsgId);

      try {
        let body: BodyInit;
        const headers: HeadersInit = {};

        if (file) {
          const formData = new FormData();
          formData.append('message', content.trim());
          formData.append('file', file);
          formData.append('history', JSON.stringify(history));
          body = formData;
        } else {
          headers['Content-Type'] = 'application/json';
          body = JSON.stringify({
            message: content.trim(),
            history,
          });
        }

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers,
          body,
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('No response body');

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;

            try {
              const chunk = JSON.parse(data);

              switch (chunk.type) {
                case 'content':
                  if (chunk.content) {
                    updateMessageContent(assistantMsgId, chunk.content);
                  }
                  break;

                case 'metadata':
                  if (chunk.agent && chunk.variant) {
                    updateMessageMetadata(assistantMsgId, chunk.agent, chunk.variant);
                  }
                  break;

                case 'budget':
                  if (chunk.budget) {
                    setTokenBudget(chunk.budget);
                  }
                  break;

                case 'done':
                  if (chunk.analogyData) {
                    addAnalogy(chunk.analogyData);
                  }
                  if (chunk.cognitiveUpdate) {
                    updateCognitiveTracks(chunk.cognitiveUpdate);
                  }
                  break;

                case 'error':
                  updateMessageContent(
                    assistantMsgId,
                    `\n\n⚠️ **Error:** ${chunk.content || 'Unknown error occurred'}`
                  );
                  break;
              }
            } catch {
              // Skip malformed chunks
            }
          }
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        updateMessageContent(
          assistantMsgId,
          `⚠️ **Connection Error:** ${errorMsg}\n\nPlease check your API key and try again.`
        );
      } finally {
        setStreaming(false);
      }
    },
    [
      isStreaming,
      activeSessionId,
      createSession,
      addMessage,
      getActiveSession,
      setStreaming,
      updateMessageContent,
      updateMessageMetadata,
      addAnalogy,
      updateCognitiveTracks,
      setTokenBudget,
    ]
  );

  return { sendMessage, isStreaming };
}
