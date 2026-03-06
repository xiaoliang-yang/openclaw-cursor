import { spawn, ChildProcess } from 'child_process';
import { Readable } from 'stream';
import { CursorAgentNotFoundError, CursorNotAuthenticatedError, CursorAgentFailedError } from './errors.js';

const CURSOR_AGENT_BIN = 'cursor-agent';

export function findCursorAgent(): string {
  return CURSOR_AGENT_BIN;
}

export interface CursorAgentOptions {
  workspace: string;
  model: string;
  outputFormat?: 'stream-json' | 'text';
  streamPartialOutput?: boolean;
}

export interface CursorAgentModelsOutput {
  models: Array<{ id: string; displayName?: string }>;
}

function stripAnsiCodes(str: string): string {
  // 移除 ANSI/VT100 转义码
  return str.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\x1b\]\d+;[^\x07]*\x07/g, '').trim();
}

export function parseModelsOutput(output: string): CursorAgentModelsOutput {
  // 先移除 ANSI 转义码
  const cleanOutput = stripAnsiCodes(output);
  
  const lines = cleanOutput.trim().split('\n').filter(line => {
    const trimmed = line.trim();
    // 跳过空行、标题行和提示行
    if (!trimmed) return false;
    if (trimmed === 'Available models') return false;
    if (trimmed.startsWith('Tip:')) return false;
    return true;
  });

  const models = lines.map(line => {
    const trimmed = line.trim();
    // 解析格式: "id - displayName (markers)"
    // 例如: "opus-4.6-thinking - Claude 4.6 Opus (Thinking)  (default)"
    const match = trimmed.match(/^([^-]+)\s+-\s+(.+?)(?:\s+\([^)]+\))*\s*$/);
    
    if (match) {
      const id = match[1].trim();
      let displayName = match[2].trim();
      
      // 移除 markers 如 (current), (default) 等
      displayName = displayName.replace(/\s*\([^)]+\)\s*$/g, '').trim();
      
      return { id, displayName };
    }
    
    // 简单 fallback：按第一个 " - " 分割
    const parts = trimmed.split(' - ');
    return {
      id: parts[0].trim(),
      displayName: parts[1]?.trim() || parts[0].trim()
    };
  });

  return { models };
}

export function spawnCursorAgentModels(): ChildProcess {
  const bin = findCursorAgent();
  const proc = spawn(bin, ['models'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NO_COLOR: '1' }
  });
  return proc;
}

export function spawnCursorAgentChat(
  prompt: string,
  options: CursorAgentOptions
): ChildProcess {
  const bin = findCursorAgent();
  const args = [
    '--print',
    '--output-format', options.outputFormat || 'stream-json',
  ];
  if (options.streamPartialOutput) {
    args.push('--stream-partial-output');
  }
  args.push('--workspace', options.workspace);
  args.push('--model', options.model);

  const proc = spawn(bin, args, {
    stdio: ['pipe', 'pipe', 'pipe']
  });

  if (proc.stdin) {
    proc.stdin.write(prompt);
    proc.stdin.end();
  }

  return proc;
}

export async function checkCursorAgentAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawnCursorAgentModels();
    let stdout = '';
    let stderr = '';

    proc.stdout?.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr?.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      if (code === 0 && stdout.trim().length > 0) {
        resolve(true);
      } else if (stderr.includes('not logged in') || stderr.includes('not authenticated')) {
        resolve(false);
      } else {
        resolve(false);
      }
    });

    proc.on('error', () => {
      resolve(false);
    });

    setTimeout(() => {
      proc.kill();
      resolve(false);
    }, 5000);
  });
}

export function handleProcessError(proc: ChildProcess, stderr: string): Error {
  if (stderr.includes('not logged in') || stderr.includes('not authenticated')) {
    return new CursorNotAuthenticatedError();
  }
  if (proc.exitCode !== null && proc.exitCode !== 0) {
    return new CursorAgentFailedError('cursor-agent 进程异常退出', proc.exitCode);
  }
  return new CursorAgentFailedError('cursor-agent 进程异常退出');
}
