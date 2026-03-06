// OpenClaw Provider SDK 类型定义
// 从 openclaw/src/plugin-sdk 和 openclaw/src/plugins/types.ts 复制

export type ProviderAuthKind = "oauth" | "api_key" | "token" | "device_code" | "custom";

export type WizardPrompter = {
  text: (opts: {
    message: string;
    initialValue?: string;
    validate?: (v: string) => string | void;
  }) => Promise<string>;
  password: (opts: { message: string }) => Promise<string>;
  note: (message: string) => void;
  progress: (message: string) => { update: (msg: string) => void; stop: (msg?: string) => void };
};

export type ProviderAuthContext = {
  config: unknown;
  agentDir?: string;
  workspaceDir?: string;
  prompter: WizardPrompter;
  runtime: unknown;
  isRemote: boolean;
  openUrl: (url: string) => Promise<void>;
  oauth: {
    createVpsAwareHandlers: unknown;
  };
};

export type AuthProfileCredential =
  | { type: "api_key"; provider: string; key: string }
  | { type: "oauth"; provider: string; access: string; refresh?: string; expires?: number }
  | { type: "token"; provider: string; token: string };

export type ModelDefinitionConfig = {
  id: string;
  name: string;
  api?: string;
  reasoning: boolean;
  input: Array<"text" | "image">;
  cost: {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
  };
  contextWindow: number;
  maxTokens: number;
};

export type ProviderAuthResult = {
  profiles: Array<{ profileId: string; credential: AuthProfileCredential }>;
  configPatch?: {
    models?: {
      providers?: Record<string, {
        baseUrl: string;
        api?: string;
        apiKey?: string;
        models: ModelDefinitionConfig[];
      }>;
    };
  };
  defaultModel?: string;
  notes?: string[];
};

export type ProviderAuthMethod = {
  id: string;
  label: string;
  hint?: string;
  kind: ProviderAuthKind;
  run: (ctx: ProviderAuthContext) => Promise<ProviderAuthResult>;
};

export type ProviderPlugin = {
  id: string;
  label: string;
  docsPath?: string;
  aliases?: string[];
  envVars?: string[];
  auth: ProviderAuthMethod[];
};

export type OpenClawPluginApi = {
  registerProvider: (provider: ProviderPlugin) => void;
};

export type OpenClawPluginConfigSchema = Record<string, never>;

export function emptyPluginConfigSchema(): OpenClawPluginConfigSchema {
  return {};
}
