export type ProxyStatus = 'stopped' | 'starting' | 'running' | 'error';

export interface ProxyServer {
  host: string;
  port: number;
  portRange: [number, number];
  status: ProxyStatus;
}

export interface Model {
  id: string;
  displayName?: string;
  ownedBy: 'cursor';
}

export interface ModelCache {
  models: Model[];
  cachedAt: number;
  ttl: number;
}

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionRequest {
  model: string;
  messages: Message[];
  stream?: boolean;
}

export interface ProviderConfig {
  id: string;
  baseUrl: string;
  api: string;
  models: Model[];
}

export interface ChatCompletionResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: Message;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ChatCompletionChunk {
  id: string;
  object: 'chat.completion.chunk';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: Partial<Message>;
    finish_reason: string | null;
  }>;
}

export interface OpenAIError {
  error: {
    message: string;
    type: string;
    code: string;
  };
}
