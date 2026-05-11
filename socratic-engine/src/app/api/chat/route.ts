import { NextRequest } from 'next/server';
import { getTokenBudget } from '@/lib/tokenTracker';
import { socraticGraph } from '@/lib/langgraph';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    let message = '';
    let history = [];
    let fileToProcess: File | null = null;

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      message = formData.get('message') as string;
      fileToProcess = formData.get('file') as File;
      try {
        history = JSON.parse(formData.get('history') as string || '[]');
      } catch { history = []; }
    } else {
      const body = await req.json();
      message = body.message;
      history = body.history || [];
    }

    if (!message || typeof message !== 'string') {
      return new Response(JSON.stringify({ error: 'Message is required' }), { status: 400 });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          if (fileToProcess && fileToProcess.size > 0) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', content: '\n\n*(Processing uploaded document...)*\n\n' })}\n\n`));
            const { parseDocument } = await import('@/lib/rag/documentParser');
            const { addDocumentToStore } = await import('@/lib/rag/vectorStore');
            const parsed = await parseDocument(fileToProcess);
            await addDocumentToStore(parsed.text, parsed.metadata);
          }

          // Invoke LangGraph workflow with streaming controller
          await socraticGraph.invoke({
            lastUserMessage: message,
            messages: history,
          }, {
            configurable: { controller, encoder }
          });

          // Send budget update
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'budget', budget: getTokenBudget() })}\n\n`));

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', content: errorMsg })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMsg }), { status: 500 });
  }
}

export async function GET() {
  const budget = getTokenBudget();
  return new Response(JSON.stringify(budget), {
    headers: { 'Content-Type': 'application/json' },
  });
}
