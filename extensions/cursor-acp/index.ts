import { Proxy } from './src/proxy-server.js';
import { ProviderConfig } from './src/types.js';

let proxy: Proxy | null = null;

export function registerProvider(): ProviderConfig {
  proxy = new Proxy({
    host: process.env.CURSOR_ACP_HOST || '127.0.0.1',
    port: parseInt(process.env.CURSOR_ACP_PORT || '32124', 10)
  });

  return {
    id: 'cursor-acp',
    baseUrl: `http://${proxy.host}:${proxy.port}/v1`,
    api: 'openai-completions',
    models: []
  };
}

export async function activate(): Promise<void> {
  if (!proxy) {
    throw new Error('插件未注册，请先调用 registerProvider()');
  }
  await proxy.start();
}

export async function deactivate(): Promise<void> {
  if (proxy) {
    await proxy.stop();
    proxy = null;
  }
}

export { Proxy } from './src/proxy-server.js';
export * from './src/types.js';
export * from './src/errors.js';
export * from './src/models.js';
export * from './src/handler.js';
export * from './src/cursor-agent.js';
