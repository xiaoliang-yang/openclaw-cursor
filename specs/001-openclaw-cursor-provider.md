# OpenClaw Cursor Provider 设计方案

## 1. 项目概述

**项目名称**: openclaw-cursor  
**目标**: 让 OpenClaw 复用 Cursor 订阅，无需单独购买模型 API  
**架构模式**: OpenClaw 原生 Provider 插件（动态模型发现）

## 2. 整体架构

```
┌─────────────────────────────────────────────────────────────────────┐
│                         OpenClaw                                    │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │  ProviderPlugin (cursor)                                      │ │
│  │  - id: "cursor"                                               │ │
│  │  - label: "Cursor (复用订阅)"                                  │ │
│  │  - aliases: ["cr", "cursor"]                                  │ │
│  │  - auth.run(): 获取动态模型列表                                │ │
│  └───────────────────────────────────────────────────────────────┘ │
│                          │                                          │
│                          ▼                                          │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │  OpenClaw Core Agent Runner                                   │ │
│  │  - 直接发送 HTTP 请求到代理地址                                │ │
│  │  - 使用 openai-completions API 格式                           │ │
│  └───────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    Local Proxy Server (127.0.0.1:32124)             │
│  ┌──────────────────┐    ┌──────────────────┐                      │
│  │ /v1/models       │    │ /v1/chat/        │                      │
│  │ (OpenAI format)  │───▶│ completions      │                      │
│  └──────────────────┘    └────────┬─────────┘                      │
│                                    │                                │
│                                    ▼                                │
│                           ┌─────────────────┐                       │
│                           │  cursor-agent   │                       │
│                           │  (CLI wrapper)  │                       │
│                           └────────┬────────┘                       │
│                                    │                                │
│                                    ▼                                │
│                           ┌─────────────────┐                       │
│                           │  Cursor API     │                       │
│                           │  (Internal)     │                       │
│                           └─────────────────┘                       │
└─────────────────────────────────────────────────────────────────────┘
```

## 3. 关键设计决策

### 3.1 模型 ID 命名
```
cursor/cursor-auto              # Cursor 自动选择（默认）
cursor/cursor-composer-1.5      # Composer 1.5
cursor/cursor-gpt-5.3-codex     # GPT-5.3 Codex
cursor/cursor-opus-4.6-thinking # Claude 4.6 Opus (Thinking)
...
```

### 3.2 模型元数据策略

由于有 40+ 模型，采用**模式匹配**而非逐个硬编码：

```typescript
const MODEL_METADATA_RULES = [
  // GPT 系列
  { pattern: /^gpt-5\.3/, contextWindow: 200000, maxTokens: 8192, reasoning: true },
  { pattern: /^gpt-5\.2/, contextWindow: 128000, maxTokens: 4096, reasoning: false },
  { pattern: /^gpt-5\.1/, contextWindow: 128000, maxTokens: 4096, reasoning: false },
  
  // Claude 系列
  { pattern: /^opus-4\.6/, contextWindow: 200000, maxTokens: 8192, reasoning: true },
  { pattern: /^opus-4\.5/, contextWindow: 200000, maxTokens: 8192, reasoning: true },
  { pattern: /^sonnet-4\.6/, contextWindow: 200000, maxTokens: 8192, reasoning: false },
  { pattern: /^sonnet-4\.5/, contextWindow: 200000, maxTokens: 8192, reasoning: false },
  
  // Gemini 系列
  { pattern: /^gemini-3\.1/, contextWindow: 1000000, maxTokens: 8192, reasoning: false },
  { pattern: /^gemini-3/, contextWindow: 1000000, maxTokens: 8192, reasoning: false },
  
  // 其他
  { pattern: /^grok/, contextWindow: 128000, maxTokens: 4096, reasoning: false },
  { pattern: /^kimi/, contextWindow: 256000, maxTokens: 8192, reasoning: true },
  
  // Auto 特殊处理
  { 
    pattern: /^auto$/, 
    contextWindow: 200000,  // 最大值，兼容所有模型
    maxTokens: 8192, 
    reasoning: false 
  },
  
  // 默认
  { pattern: /.*/, contextWindow: 128000, maxTokens: 4096, reasoning: false },
];
```

### 3.3 代理生命周期（Phase 2）

```typescript
// 插件加载时自动启动代理
export async function activate() {
  proxy = new Proxy({ host: '127.0.0.1', port: 32124 });
  await proxy.start();
}

// 插件卸载时自动停止
export async function deactivate() {
  if (proxy) {
    await proxy.stop();
    proxy = null;
  }
}

// Provider 注册
export function register(api: OpenClawPluginApi) {
  api.registerProvider({
    id: 'cursor',
    auth: [{
      run: async (ctx) => {
        // 代理已在 activate 时启动
        // 只需获取模型列表并返回配置
        const models = await fetchCursorModels();
        return {
          configPatch: { ... },
          defaultModel: 'cursor/cursor-auto', // 默认使用 auto
        };
      }
    }]
  });
}
```

### 3.4 成本处理

所有模型成本设为 0（复用 Cursor 订阅）：

```typescript
cost: {
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
}
```

## 4. 实施任务清单

### Phase 1: 验证可行性（30分钟）
- [ ] 启动现有代理测试 `/v1/models` 端点
- [ ] 用 curl 测试 chat completion
- [ ] 确认端到端可行

### Phase 2: 完整实现（3-4小时）

#### 任务 2.1: 项目结构调整
```
extensions/openclaw-cursor/
├── src/
│   ├── openclaw-types.ts      # NEW: OpenClaw Provider 类型定义
│   ├── model-metadata.ts      # NEW: 模型元数据映射规则
│   ├── cursor-agent.ts        # UPDATE: 解析新格式
│   ├── proxy-server.ts        # EXISTING: HTTP 代理服务器
│   ├── handler.ts             # EXISTING: 请求处理
│   ├── types.ts               # EXISTING: 内部类型
│   └── errors.ts              # EXISTING: 错误定义
├── index.ts                   # UPDATE: Provider 插件入口
├── package.json               # UPDATE: 添加 plugin metadata
├── openclaw.plugin.json       # UPDATE: 插件配置
└── tsconfig.json              # EXISTING
```

#### 任务 2.2: 更新 package.json
- 添加 `openclaw.plugin.json` 路径
- 添加 plugin metadata

#### 任务 2.3: 创建 src/openclaw-types.ts
- ProviderAuthContext 类型
- ProviderAuthResult 类型
- ProviderAuthMethod 类型
- ProviderPlugin 类型
- OpenClawPluginApi 类型

#### 任务 2.4: 创建 src/model-metadata.ts
- MODEL_METADATA_RULES 规则数组
- resolveModelMetadata(modelId) 函数

#### 任务 2.5: 更新 src/cursor-agent.ts
- 更新 parseModelsOutput() 解析新格式
- 处理 auto、current、default 标记

#### 任务 2.6: 重写 index.ts
- 实现 activate() 启动代理
- 实现 deactivate() 停止代理
- 实现 register() 注册 Provider
- 实现 auth.run() 动态配置

#### 任务 2.7: 测试和验证
- 编译检查
- 运行测试
- 端到端验证

## 5. 文件清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `package.json` | 修改 | 添加 plugin metadata |
| `openclaw.plugin.json` | 修改 | 声明为 Provider 插件 |
| `src/openclaw-types.ts` | 新建 | Provider 类型定义 |
| `src/model-metadata.ts` | 新建 | 模型元数据映射 |
| `src/cursor-agent.ts` | 修改 | 更新解析函数 |
| `index.ts` | 重写 | Provider 入口 |

## 6. 命名约定

- **项目名**: openclaw-cursor
- **Provider ID**: cursor
- **Provider Label**: Cursor (复用订阅)
- **Aliases**: cr, cursor
- **模型前缀**: cursor/cursor-{model-id}

## 7. 参考信息

### cursor-agent models 输出示例
```
Available models

auto - Auto  (current)
composer-1.5 - Composer 1.5
composer-1 - Composer 1
gpt-5.3-codex-low - GPT-5.3 Codex Low
...
opus-4.6-thinking - Claude 4.6 Opus (Thinking)  (default)
...
kimi-k2.5 - Kimi K2.5
```

### Node.js 版本
- v22.22.0

### 依赖
- TypeScript 5.0+
- Node.js 18+
- cursor-agent CLI (已安装)
