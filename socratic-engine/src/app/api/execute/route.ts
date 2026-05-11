/* ============================================================
   API ROUTE: /api/execute
   
   POST endpoint for code execution.
   Accepts code + language, returns execution results.
   ============================================================ */

import { NextRequest } from 'next/server';
import { executeCode, detectLanguage, type SupportedLanguage } from '@/lib/codeExecutor';

export const runtime = 'nodejs';
export const maxDuration = 15;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, language: langHint } = body;

    if (!code || typeof code !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Code is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (code.length > 50000) {
      return new Response(
        JSON.stringify({ error: 'Code too long (50KB limit)' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const language: SupportedLanguage = detectLanguage(code, langHint);
    const result = executeCode(code, language);

    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMsg }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
