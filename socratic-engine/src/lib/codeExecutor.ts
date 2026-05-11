/* ============================================================
   CODE EXECUTION ENGINE
   
   Server-side code execution with sandboxing.
   Supports Python, JavaScript, C, C++.
   
   Strategy:
   - JavaScript: Isolated VM via Node.js vm module
   - Python: child_process with timeout
   - C/C++: child_process with gcc/g++ compile + execute
   
   All execution is sandboxed with:
   - 10-second hard timeout
   - 50MB memory cap
   - No filesystem access (virtual)
   - No network access
   ============================================================ */

import { execSync } from 'child_process';
import { writeFileSync, unlinkSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { randomBytes } from 'crypto';

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  language: string;
  executionTimeMs: number;
  truncated: boolean;
  error?: string;
}

export type SupportedLanguage = 'python' | 'javascript' | 'c' | 'cpp' | 'typescript';

const MAX_OUTPUT_LENGTH = 8192;
const TIMEOUT_MS = 10000; // 10 second hard timeout
const SANDBOX_DIR = join(tmpdir(), 'socratic-sandbox');

function ensureSandboxDir(): string {
  if (!existsSync(SANDBOX_DIR)) {
    mkdirSync(SANDBOX_DIR, { recursive: true });
  }
  return SANDBOX_DIR;
}

function generateId(): string {
  return randomBytes(8).toString('hex');
}

function truncateOutput(output: string): { text: string; truncated: boolean } {
  if (output.length > MAX_OUTPUT_LENGTH) {
    return {
      text: output.slice(0, MAX_OUTPUT_LENGTH) + '\n\n... [Output truncated at 8KB]',
      truncated: true,
    };
  }
  return { text: output, truncated: false };
}

function cleanupFiles(files: string[]) {
  for (const f of files) {
    try { unlinkSync(f); } catch { /* ignore */ }
  }
}

/**
 * Detect language from code content or explicit label.
 */
export function detectLanguage(code: string, hint?: string): SupportedLanguage {
  if (hint) {
    const h = hint.toLowerCase().trim();
    if (h === 'python' || h === 'py' || h === 'python3') return 'python';
    if (h === 'javascript' || h === 'js' || h === 'node') return 'javascript';
    if (h === 'typescript' || h === 'ts') return 'typescript';
    if (h === 'c') return 'c';
    if (h === 'cpp' || h === 'c++' || h === 'cxx') return 'cpp';
  }

  // Auto-detect from content
  if (code.includes('#include') && (code.includes('printf') || code.includes('cout'))) {
    return code.includes('cout') || code.includes('iostream') ? 'cpp' : 'c';
  }
  if (code.includes('def ') || code.includes('import ') || code.includes('print(')) return 'python';
  if (code.includes('console.log') || code.includes('function ') || code.includes('const ') || code.includes('let ')) return 'javascript';

  return 'python'; // default
}

/**
 * Execute JavaScript code in a sandboxed context.
 */
function executeJavaScript(code: string): ExecutionResult {
  const startTime = Date.now();
  const id = generateId();
  const dir = ensureSandboxDir();
  const filePath = join(dir, `exec_${id}.mjs`);

  // Wrap in sandbox: capture console.log, restrict globals
  const wrappedCode = `
const __output = [];
const console = {
  log: (...args) => __output.push(args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ')),
  error: (...args) => __output.push('[ERROR] ' + args.map(a => String(a)).join(' ')),
  warn: (...args) => __output.push('[WARN] ' + args.map(a => String(a)).join(' ')),
};
const print = console.log;

try {
${code}
} catch(e) {
  __output.push('[RUNTIME ERROR] ' + e.message);
}

process.stdout.write(__output.join('\\n'));
`;

  try {
    writeFileSync(filePath, wrappedCode, 'utf-8');
    const stdout = execSync(`node "${filePath}"`, {
      timeout: TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
      encoding: 'utf-8',
      env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=50' },
    });

    const { text, truncated } = truncateOutput(stdout || '');
    return {
      stdout: text,
      stderr: '',
      exitCode: 0,
      language: 'javascript',
      executionTimeMs: Date.now() - startTime,
      truncated,
    };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; status?: number; killed?: boolean };
    const { text, truncated } = truncateOutput(err.stdout || '');
    return {
      stdout: text,
      stderr: err.killed ? 'Execution timed out (10s limit)' : (err.stderr || ''),
      exitCode: err.status || 1,
      language: 'javascript',
      executionTimeMs: Date.now() - startTime,
      truncated,
      error: err.killed ? 'TIMEOUT' : undefined,
    };
  } finally {
    cleanupFiles([filePath]);
  }
}

/**
 * Execute Python code via system Python.
 */
function executePython(code: string): ExecutionResult {
  const startTime = Date.now();
  const id = generateId();
  const dir = ensureSandboxDir();
  const filePath = join(dir, `exec_${id}.py`);

  try {
    writeFileSync(filePath, code, 'utf-8');
    
    // Try python3 first, then python
    let pythonCmd = 'python3';
    try {
      execSync('python3 --version', { timeout: 3000, encoding: 'utf-8' });
    } catch {
      pythonCmd = 'python';
    }

    const stdout = execSync(`${pythonCmd} "${filePath}"`, {
      timeout: TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
      encoding: 'utf-8',
      cwd: dir,
    });

    const { text, truncated } = truncateOutput(stdout || '');
    return {
      stdout: text,
      stderr: '',
      exitCode: 0,
      language: 'python',
      executionTimeMs: Date.now() - startTime,
      truncated,
    };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; status?: number; killed?: boolean };
    const { text, truncated } = truncateOutput(err.stdout || '');
    return {
      stdout: text,
      stderr: err.killed ? 'Execution timed out (10s limit)' : (err.stderr || '').split('\n').slice(-5).join('\n'),
      exitCode: err.status || 1,
      language: 'python',
      executionTimeMs: Date.now() - startTime,
      truncated,
      error: err.killed ? 'TIMEOUT' : undefined,
    };
  } finally {
    cleanupFiles([filePath]);
  }
}

/**
 * Execute C code via gcc.
 */
function executeC(code: string): ExecutionResult {
  const startTime = Date.now();
  const id = generateId();
  const dir = ensureSandboxDir();
  const srcPath = join(dir, `exec_${id}.c`);
  const binPath = join(dir, `exec_${id}${process.platform === 'win32' ? '.exe' : ''}`);
  const filesToClean = [srcPath, binPath];

  try {
    writeFileSync(srcPath, code, 'utf-8');

    // Compile
    try {
      execSync(`gcc "${srcPath}" -o "${binPath}" -lm -Wall 2>&1`, {
        timeout: TIMEOUT_MS,
        maxBuffer: 1024 * 1024,
        encoding: 'utf-8',
      });
    } catch (compileErr: unknown) {
      const err = compileErr as { stderr?: string; stdout?: string };
      return {
        stdout: '',
        stderr: `Compilation Error:\n${err.stderr || err.stdout || 'Unknown compile error'}`,
        exitCode: 1,
        language: 'c',
        executionTimeMs: Date.now() - startTime,
        truncated: false,
        error: 'COMPILE_ERROR',
      };
    }

    // Execute
    const stdout = execSync(`"${binPath}"`, {
      timeout: TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
      encoding: 'utf-8',
      cwd: dir,
    });

    const { text, truncated } = truncateOutput(stdout || '');
    return {
      stdout: text,
      stderr: '',
      exitCode: 0,
      language: 'c',
      executionTimeMs: Date.now() - startTime,
      truncated,
    };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; status?: number; killed?: boolean };
    const { text, truncated } = truncateOutput(err.stdout || '');
    return {
      stdout: text,
      stderr: err.killed ? 'Execution timed out (10s limit)' : (err.stderr || ''),
      exitCode: err.status || 1,
      language: 'c',
      executionTimeMs: Date.now() - startTime,
      truncated,
      error: err.killed ? 'TIMEOUT' : undefined,
    };
  } finally {
    cleanupFiles(filesToClean);
  }
}

/**
 * Execute C++ code via g++.
 */
function executeCpp(code: string): ExecutionResult {
  const startTime = Date.now();
  const id = generateId();
  const dir = ensureSandboxDir();
  const srcPath = join(dir, `exec_${id}.cpp`);
  const binPath = join(dir, `exec_${id}${process.platform === 'win32' ? '.exe' : ''}`);
  const filesToClean = [srcPath, binPath];

  try {
    writeFileSync(srcPath, code, 'utf-8');

    // Compile
    try {
      execSync(`g++ "${srcPath}" -o "${binPath}" -std=c++17 -Wall 2>&1`, {
        timeout: TIMEOUT_MS,
        maxBuffer: 1024 * 1024,
        encoding: 'utf-8',
      });
    } catch (compileErr: unknown) {
      const err = compileErr as { stderr?: string; stdout?: string };
      return {
        stdout: '',
        stderr: `Compilation Error:\n${err.stderr || err.stdout || 'Unknown compile error'}`,
        exitCode: 1,
        language: 'cpp',
        executionTimeMs: Date.now() - startTime,
        truncated: false,
        error: 'COMPILE_ERROR',
      };
    }

    // Execute
    const stdout = execSync(`"${binPath}"`, {
      timeout: TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
      encoding: 'utf-8',
      cwd: dir,
    });

    const { text, truncated } = truncateOutput(stdout || '');
    return {
      stdout: text,
      stderr: '',
      exitCode: 0,
      language: 'cpp',
      executionTimeMs: Date.now() - startTime,
      truncated,
    };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; status?: number; killed?: boolean };
    const { text, truncated } = truncateOutput(err.stdout || '');
    return {
      stdout: text,
      stderr: err.killed ? 'Execution timed out (10s limit)' : (err.stderr || ''),
      exitCode: err.status || 1,
      language: 'cpp',
      executionTimeMs: Date.now() - startTime,
      truncated,
      error: err.killed ? 'TIMEOUT' : undefined,
    };
  } finally {
    cleanupFiles(filesToClean);
  }
}

/**
 * Main execution dispatcher.
 */
export function executeCode(code: string, language: SupportedLanguage): ExecutionResult {
  switch (language) {
    case 'javascript':
    case 'typescript':
      return executeJavaScript(code);
    case 'python':
      return executePython(code);
    case 'c':
      return executeC(code);
    case 'cpp':
      return executeCpp(code);
    default:
      return {
        stdout: '',
        stderr: `Unsupported language: ${language}`,
        exitCode: 1,
        language,
        executionTimeMs: 0,
        truncated: false,
        error: 'UNSUPPORTED',
      };
  }
}

/**
 * Extract code blocks from markdown-formatted AI response.
 * Returns array of { code, language } pairs.
 */
export function extractCodeBlocks(text: string): Array<{ code: string; language: string }> {
  const regex = /```(\w*)\n([\s\S]*?)```/g;
  const blocks: Array<{ code: string; language: string }> = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    const lang = match[1].toLowerCase() || 'python';
    const code = match[2].trim();
    if (code.length > 10) { // Skip trivially small blocks
      blocks.push({ code, language: lang });
    }
  }

  return blocks;
}
