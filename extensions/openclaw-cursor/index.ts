/**
 * OpenClaw Cursor Provider Plugin
 * 
 * Allows OpenClaw to use Cursor subscription as LLM provider.
 * Provides dynamic model discovery and local HTTP proxy for OpenAI-compatible API.
 */

import {
  emptyPluginConfigSchema,
  type OpenClawPluginApi,
  type ProviderAuthContext,
  type ProviderAuthResult,
  type ModelDefinitionConfig,
} from "./src/openclaw-types.js";
import { spawnCursorAgentModels, parseModelsOutput, type CursorAgentModelsOutput } from "./src/cursor-agent.js";
import { Proxy } from "./src/proxy-server.js";
import { resolveModelMetadata } from "./src/model-metadata.js";

const PROVIDER_ID = "cursor";
const PROVIDER_LABEL = "Cursor (复用订阅)";
const DEFAULT_PORT = 32124;

// 全局代理实例
let proxy: Proxy | null = null;

// 模型列表项类型
type CursorModel = {
  id: string;
  displayName?: string;
};

/**
 * 从 cursor-agent 获取可用模型列表
 */
async function fetchCursorModels(): Promise<CursorModel[]> {
  return new Promise((resolve, reject) => {
    const proc = spawnCursorAgentModels();
    let stdout = "";
    let stderr = "";

    proc.stdout?.on("data", (data) => {
      stdout += data.toString();
    });

    proc.stderr?.on("data", (data) => {
      stderr += data.toString();
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`cursor-agent models 失败: ${stderr || "未知错误"}`));
        return;
      }

      try {
        const result: CursorAgentModelsOutput = parseModelsOutput(stdout);
        const models: CursorModel[] = result.models;
        resolve(models);
      } catch (err) {
        reject(new Error(`解析模型列表失败: ${err}`));
      }
    });

    proc.on("error", (err) => {
      reject(err);
    });

    // 5秒超时
    setTimeout(() => {
      proc.kill();
      reject(new Error("获取模型列表超时"));
    }, 5000);
  });
}

/**
 * 启动本地代理服务器
 */
async function startProxy(): Promise<string> {
  const host = process.env.CURSOR_ACP_HOST || "127.0.0.1";
  const port = parseInt(process.env.CURSOR_ACP_PORT || String(DEFAULT_PORT), 10);

  proxy = new Proxy({ host, port });
  await proxy.start();

  return `http://${host}:${port}/v1`;
}

/**
 * 停止本地代理服务器
 */
async function stopProxy(): Promise<void> {
  if (proxy) {
    await proxy.stop();
    proxy = null;
  }
}

/**
 * 插件激活时调用
 * 启动代理服务器
 */
export async function activate(): Promise<void> {
  if (proxy) {
    return; // 已经启动
  }

  try {
    await startProxy();
    console.log(`[openclaw-cursor] Proxy started at http://${process.env.CURSOR_ACP_HOST || "127.0.0.1"}:${process.env.CURSOR_ACP_PORT || DEFAULT_PORT}/v1`);
  } catch (err) {
    console.error(`[openclaw-cursor] Failed to start proxy: ${err}`);
    throw err;
  }
}

/**
 * 插件停用时调用
 * 停止代理服务器
 */
export async function deactivate(): Promise<void> {
  await stopProxy();
  console.log("[openclaw-cursor] Proxy stopped");
}

/**
 * 注册 Provider 插件
 */
export function register(api: OpenClawPluginApi): void {
  api.registerProvider({
    id: PROVIDER_ID,
    label: PROVIDER_LABEL,
    aliases: ["cr", "cursor"],
    docsPath: "/providers/cursor",
    envVars: ["CURSOR_ACP_HOST", "CURSOR_ACP_PORT"],

    auth: [
      {
        id: "local",
        label: "本地代理",
        hint: "启动本地代理服务器并获取可用模型",
        kind: "custom",
        run: async (ctx: ProviderAuthContext): Promise<ProviderAuthResult> => {
          // 1. 确保代理已启动
          if (!proxy) {
            ctx.prompter.note("正在启动 Cursor 代理服务器...");
            try {
              await activate();
            } catch (err) {
              throw new Error(`启动代理失败: ${err}`);
            }
          }

          const baseUrl = `http://${process.env.CURSOR_ACP_HOST || "127.0.0.1"}:${process.env.CURSOR_ACP_PORT || DEFAULT_PORT}/v1`;
          ctx.prompter.note(`代理服务器已启动: ${baseUrl}`);

          // 2. 获取可用模型
          const progress = ctx.prompter.progress("正在获取 Cursor 可用模型...");

          let models: CursorModel[];
          try {
            models = await fetchCursorModels();
          } catch (err) {
            progress.stop("获取模型失败");
            throw new Error(`获取模型失败: ${err}`);
          }

          progress.stop("获取成功");

          if (models.length === 0) {
            throw new Error("未获取到任何可用模型，请确保 cursor-agent 已登录");
          }

          // 3. 构建模型定义
          const modelDefinitions: ModelDefinitionConfig[] = models.map((m: CursorModel) => {
            const metadata = resolveModelMetadata(m.id);
            const displayName: string = m.displayName || m.id;
            
            return {
              id: m.id,
              name: displayName,
              api: "openai-completions" as const,
              reasoning: metadata.reasoning,
              input: metadata.input,
              cost: {
                input: 0,
                output: 0,
                cacheRead: 0,
                cacheWrite: 0,
              },
              contextWindow: metadata.contextWindow,
              maxTokens: metadata.maxTokens,
            };
          });

          // 4. 确定默认模型（优先使用 auto）
          const hasAuto = models.some((m) => m.id === "auto");
          const defaultModel = hasAuto
            ? `${PROVIDER_ID}/auto`
            : `${PROVIDER_ID}/${models[0].id}`;

          // 5. 返回认证结果
          return {
            profiles: [
              {
                profileId: `${PROVIDER_ID}:default`,
                credential: {
                  type: "token" as const,
                  provider: PROVIDER_ID,
                  token: "cursor-acp-token",
                },
              },
            ],
            configPatch: {
              models: {
                providers: {
                  [PROVIDER_ID]: {
                    baseUrl,
                    api: "openai-completions",
                    models: modelDefinitions,
                  },
                },
              },
            },
            defaultModel,
            notes: [
              `已配置 ${models.length} 个 Cursor 模型`,
              "代理服务器已启动并后台运行",
              "模型成本设为 0（复用 Cursor 订阅）",
              hasAuto ? "默认模型: Auto（Cursor 自动选择）" : `默认模型: ${models[0].id}`,
            ],
          };
        },
      },
    ],
  });
}

/**
 * 插件配置 Schema
 */
export const configSchema = emptyPluginConfigSchema();

/**
 * 默认导出
 */
export default {
  id: "openclaw-cursor",
  name: "OpenClaw Cursor Provider",
  description: "Use Cursor subscription as LLM provider via OpenAI-compatible API",
  configSchema,
  activate,
  deactivate,
  register,
};

// 导出内部模块
export * from "./src/types.js";
export * from "./src/errors.js";
export * from "./src/models.js";
export * from "./src/handler.js";
export * from "./src/cursor-agent.js";
export * from "./src/proxy-server.js";
export * from "./src/model-metadata.js";
export * from "./src/openclaw-types.js";
