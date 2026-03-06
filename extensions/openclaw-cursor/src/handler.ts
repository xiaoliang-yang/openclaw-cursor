import { ChatCompletionRequest, ChatCompletionResponse, ChatCompletionChunk, Message } from './types.js';
import { spawnCursorAgentChat, handleProcessError } from './cursor-agent.js';
import { ValidationError } from './errors.js';

const PROVIDER_PREFIX = 'cursor/';

export function stripModelPrefix(model: string): string {
  // 移除 provider 前缀: cursor/auto -> auto
  if (model.startsWith(PROVIDER_PREFIX)) {
    return model.slice(PROVIDER_PREFIX.length);
  }
  // 兼容旧格式 cursor-acp/
  if (model.startsWith('cursor-acp/')) {
    return model.slice('cursor-acp/'.length);
  }
  return model;
}

function buildPrompt(messages: Message[]): string {
  return messages
    .filter(m => m.content && m.content.trim().length > 0)
    .map(m => {
      if (m.role === 'system') {
        return `System: ${m.content}`;
      }
      return `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`;
    })
    .join('\n\n');
}

export async function handleChatCompletion(
  request: ChatCompletionRequest,
  streamCallback?: (chunk: ChatCompletionChunk) => void
): Promise<ChatCompletionResponse | void> {
  const model = stripModelPrefix(request.model);
  const prompt = buildPrompt(request.messages);
  const workspace = process.cwd();

  const proc = spawnCursorAgentChat(prompt, {
    workspace,
    model,
    outputFormat: 'stream-json',
    streamPartialOutput: true
  });

  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';

    proc.stdout?.on('data', (data) => {
      const lines = data.toString().split('\n').filter(Boolean);
      
      for (const line of lines) {
        try {
          const parsed = JSON.parse(line);
          stdout += line + '\n';

          if (streamCallback) {
            const chunk: ChatCompletionChunk = {
              id: `chatcmpl-${Date.now()}`,
              object: 'chat.completion.chunk',
              created: Math.floor(Date.now() / 1000),
              model: request.model,
              choices: [{
                index: 0,
                delta: { content: parsed.content || parsed.text || '' },
                finish_reason: null
              }]
            };
            streamCallback(chunk);
          }
        } catch {
          // ignore parse errors
        }
      }
    });

    proc.stderr?.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      if (code !== 0 && !stdout) {
        reject(handleProcessError(proc, stderr));
        return;
      }

      if (streamCallback) {
        const endChunk: ChatCompletionChunk = {
          id: `chatcmpl-${Date.now()}`,
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now() / 1000),
          model: request.model,
          choices: [{
            index: 0,
            delta: {},
            finish_reason: 'stop'
          }]
        };
        streamCallback(endChunk);
        resolve();
      } else {
        const response: ChatCompletionResponse = {
          id: `chatcmpl-${Date.now()}`,
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: request.model,
          choices: [{
            index: 0,
            message: { role: 'assistant', content: stdout },
            finish_reason: 'stop'
          }],
          usage: {
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0
          }
        };
        resolve(response);
      }
    });

    proc.on('error', (err) => {
      reject(err);
    });
  });
}
