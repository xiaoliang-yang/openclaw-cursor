import * as http from 'http';
import * as net from 'net';
import { URL } from 'url';
import { ProxyServer, ChatCompletionRequest } from './types.js';
import { modelManager } from './models.js';
import { handleChatCompletion } from './handler.js';
import { toOpenAIError, PortConflictError, ValidationError } from './errors.js';
import { checkCursorAgentAvailable } from './cursor-agent.js';

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = 32124;
const PORT_RANGE_START = 32124;
const PORT_RANGE_END = 32279;

export class Proxy implements ProxyServer {
  host: string;
  port: number;
  portRange: [number, number];
  status: 'stopped' | 'starting' | 'running' | 'error';
  private server: http.Server | null = null;
  private activeProcesses: Set<NodeJS.Timeout> = new Set();

  constructor(options?: { host?: string; port?: number; portRange?: [number, number] }) {
    this.host = options?.host || DEFAULT_HOST;
    this.port = options?.port || DEFAULT_PORT;
    this.portRange = options?.portRange || [PORT_RANGE_START, PORT_RANGE_END];
    this.status = 'stopped';
  }

  async start(): Promise<void> {
    this.status = 'starting';
    
    const available = await checkCursorAgentAvailable();
    if (!available) {
      console.warn('[cursor-acp] 警告: cursor-agent 不可用或未认证');
    }

    const port = await this.findAvailablePort();
    this.port = port;

    return new Promise((resolve, reject) => {
      this.server = http.createServer(this.handleRequest.bind(this));
      
      this.server.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          reject(new PortConflictError(this.portRange));
        } else {
          reject(err);
        }
      });

      this.server.listen(this.port, this.host, () => {
        this.status = 'running';
        console.log(`[cursor-acp] 代理服务已启动: http://${this.host}:${this.port}`);
        resolve();
      });
    });
  }

  private async findAvailablePort(): Promise<number> {
    for (let port = this.portRange[0]; port <= this.portRange[1]; port++) {
      const available = await this.isPortAvailable(port);
      if (available) {
        return port;
      }
    }
    throw new PortConflictError(this.portRange);
  }

  private isPortAvailable(port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const server = net.createServer();
      server.once('error', () => resolve(false));
      server.once('listening', () => {
        server.close();
        resolve(true);
      });
      server.listen(port, this.host);
    });
  }

  async stop(): Promise<void> {
    if (!this.server) return;
    
    this.activeProcesses.forEach(id => clearTimeout(id));
    this.activeProcesses.clear();

    return new Promise((resolve) => {
      this.server?.close(() => {
        this.status = 'stopped';
        console.log('[cursor-acp] 代理服务已停止');
        resolve();
      });
    });
  }

  private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    try {
      const url = new URL(req.url || '/', `http://${this.host}:${this.port}`);
      
      if (req.method === 'GET' && url.pathname === '/v1/models') {
        await this.handleModels(req, res);
      } else if (req.method === 'POST' && url.pathname === '/v1/chat/completions') {
        await this.handleChat(req, res);
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'Not Found', code: 'not_found' } }));
      }
    } catch (err) {
      const { statusCode, body } = toOpenAIError(err as Error);
      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    }
  }

  private async handleModels(_req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const models = await modelManager.getModels();
    const response = {
      object: 'list',
      data: models.map(m => ({
        id: m.id,
        object: 'model',
        created: 1709510400,
        owned_by: m.ownedBy
      }))
    };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response));
  }

  private async handleChat(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
    }

    let request: ChatCompletionRequest;
    try {
      request = JSON.parse(body);
    } catch {
      throw new ValidationError('请求体必须是有效的 JSON');
    }

    if (!request.model || !request.messages) {
      throw new ValidationError('缺少必填字段: model, messages');
    }

    const stream = request.stream ?? false;
    
    if (stream) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });
      await handleChatCompletion(request, (chunk) => {
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);
      });
      res.end('data: [DONE]\n\n');
    } else {
      const response = await handleChatCompletion(request);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(response));
    }
  }
}
