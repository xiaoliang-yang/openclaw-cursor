# OpenClaw Cursor ACP 插件 — 设计规格

## 概述

本规格描述一个**独立的 OpenClaw 插件**，使 OpenClaw 能够将用户的 **Cursor 订阅**作为 LLM 提供商使用，从而无需单独购买模型订阅。实现思路参考 **opencode-cursor**：由本地 HTTP 代理提供 OpenAI 兼容 API，通过 **cursor-agent** CLI 将请求转发给 Cursor。

- **目标：** 通过插件在 OpenClaw 中使用 Cursor 订阅。
- **手段：** 本地 HTTP 代理（OpenAI 兼容）+ `cursor-agent` CLI。
- **参考：** opencode-cursor 的架构与行为。

## 设计决策

### 1. 提供商命名

**建议：`cursor-acp`**

- 与 Cursor 的「Agent Control Protocol」(ACP) 命名一致。
- 与现有 provider id 风格一致（如 `copilot-proxy`、`github-copilot`）。
- 模型引用形式：`cursor-acp/<model>`（例如 `cursor-acp/auto`）。

### 2. 端口与绑定

- **默认端口：** 32124。
- **可配置：** 是，通过插件认证/配置（如 base URL 或端口字段）。
- **端口冲突：** 默认端口被占用时，代理**在约定范围内自动选择下一个可用端口**（如 32124–32279），与 opencode-cursor 一致。

### 3. 依赖

- **必需：** 用户 PATH 中需有 `cursor-agent`。
- **运行时：** 以 Node 18+ 为主；后续可增加 Bun 作为优化选项。
- 本规格不要求 OpenClaw 核心依赖 Bun。

### 4. 认证

- **方案 A（v1 推荐）：** 仅依赖 **`cursor-agent login`**。插件不实现自有 OAuth，只检查用户是否已执行过 `cursor-agent login`（例如通过执行 no-op 或 models 命令并检查是否成功）。
- **方案 B（可选/后续）：** 插件可提供认证流程，在插件内执行 `cursor-agent login`（如 spawn 并提示用户在终端或浏览器完成登录）。规格允许任选；v1 可先采用「用户须先执行 `cursor-agent login`」并可选提供辅助说明。
- 插件不存储 Cursor 令牌；凭证仅保存在 cursor-agent 自身状态中。

### 5. 模型列表

- **默认行为：** **按需发现**，并带**短期缓存**（如 TTL 5 分钟）。当插件或网关需要模型列表时，调用 `cursor-agent models`，结果在 TTL 内缓存。
- **回退：** 若 `cursor-agent models` 失败（如未登录、CLI 缺失），则使用**配置中已有的模型列表**（若有），以保证已有配置仍可用。
- 可选：配置项「固定模型列表」（关闭发现、仅用配置列表）；v1 不强制要求。

### 6. 运行时与代理进程

- 代理在插件加载的同一进程内运行（或由插件启动的本地小服务）。优先使用 **Node.js** 的 `http`（或等价实现），以便在 OpenClaw 默认 Node 环境下工作。
- 不要求单独的「cursor-acp 守护进程」；代理可在首次使用时启动并复用（如按工作区或 base URL）。

## 需求

### 必须实现

- 在 OpenClaw 中注册插件（provider id：`cursor-acp`）。
- 本地 HTTP 代理需：
  - 提供 OpenClaw 使用的 **OpenAI 兼容**端点：
    - `GET /v1/models`（及可选 `GET /models`）— 列出模型。
    - `POST /v1/chat/completions`（及可选 `POST /chat/completions`）— 对话补全。
  - 支持**流式**与**非流式**响应。
- 代理实现：
  - 对每次对话请求：从请求体构建 prompt，**spawn `cursor-agent`** 并传入合适参数（如 `--print`、`--output-format stream-json`、`--stream-partial-output`、`--workspace`、`--model`），将 prompt 写入 stdin，从 stdout（及可选 stderr）读取。
  - 将 `cursor-agent` 输出（如 stream-json 行）映射为 OpenAI 风格的 SSE 或 JSON 响应。
- 认证检查：在首次使用前或使用中，确认用户已登录（如执行 `cursor-agent models` 或 no-op）；若未登录，返回**明确错误**（如「请先执行 `cursor-agent login`」）。
- 模型发现：使用 `cursor-agent models` 做按需发现并带短期缓存；失败时使用配置中已有模型列表（若有）。
- 端口：默认 32124；若被占用，在约定范围内自动选择可用端口。

### 可选 / 后续

- Tool calling：可后续增加简化支持（如请求/响应中的基本 tool_call）；v1 不要求。
- 仅依赖 Bun 的优化（如更快服务器）不在本规格范围内。

## 架构

```
OpenClaw（网关 / 智能体）
    │
    │  HTTP（OpenAI 兼容）
    ▼
插件：cursor-acp
    │  config: baseUrl = http://127.0.0.1:32124/v1（或实际选用端口）
    │
    ▼
本地 HTTP 代理（Node）
    │  GET  /v1/models        → spawn: cursor-agent models
    │  POST /v1/chat/completions → spawn: cursor-agent --print --output-format stream-json ...
    │
    ▼
cursor-agent（CLI）
    │  stdin: prompt（文本）
    │  stdout: stream-json 行
    ▼
Cursor 后端（订阅）
```

- 插件注册的 provider 的 **baseUrl** 指向该本地代理。
- OpenClaw 向该 baseUrl 发送标准 OpenAI 风格请求；代理在请求与 `cursor-agent` 调用之间做转换。

## 接口

### 插件 API（OpenClaw）

- 使用 OpenClaw 插件 SDK：`registerProvider`，包含：
  - `id: "cursor-acp"`、`label`、`docsPath` 等。
  - `auth`：至少一个认证项（如「cursor-agent」或「local」），其 `run`：
    - 可选地确保代理已运行（或提示用户启动）。
    - 确保 `cursor-agent` 可用且已登录（如执行 `cursor-agent models`）；失败时返回或展示类似「请先执行 `cursor-agent login`」的提示。
    - 返回的 `configPatch` 设置 `models.providers["cursor-acp"]`，包括：
      - `baseUrl`：代理 URL（如 `http://127.0.0.1:32124/v1`）。
      - `api: "openai-completions"`。
      - `models`：来自发现或回退的列表；每个模型 id 为 `cursor-acp/<id>`（如 `cursor-acp/auto`）。
- 若插件仅注册该 provider 并启动代理，则**无需修改 OpenClaw 核心**（仅插件即可）。

### 代理 HTTP API

- **请求：** OpenAI 兼容的 `POST /v1/chat/completions` 请求体（如 `model`、`messages`、`stream`，可选 `tools`）。
- **响应：** OpenAI 兼容的 chat completion（非流式为 JSON，流式为 SSE）。响应中的 model id 可去掉 provider 前缀再传给 cursor-agent（如 `cursor-acp/auto` → `auto`）。
- **模型：** `GET /v1/models` 返回 `{ object: "list", data: [ { id, object, created, owned_by } ] }`；id 与 `cursor-agent models` 返回一致（插件或代理在写入 OpenClaw 配置时可加 `cursor-acp/` 前缀）。

### cursor-agent 约定

- **列出模型：** `cursor-agent models` — stdout 按行输出，解析得到模型 id（及可选展示名）。格式可能为「id - 展示名」等；规格假定通过解析行提取 id。
- **对话：** `cursor-agent --print --output-format stream-json --stream-partial-output --workspace <dir> --model <model>`；prompt 从 stdin 读入；stdout 为 stream-json 行。代理将这些映射为 OpenAI SSE 或单次 JSON completion。

## 需新增/修改的文件

### 新增（仅插件）

- `extensions/cursor-acp/package.json` — 包名如 `@openclaw/cursor-acp`，openclaw 扩展入口。
- `extensions/cursor-acp/openclaw.plugin.json` — 插件清单（如需要）。
- `extensions/cursor-acp/index.ts` — 插件入口；注册 provider 与 auth；启动或引用代理。
- `extensions/cursor-acp/src/proxy-server.ts`（或等价）— HTTP 服务：`/v1/models`、`/v1/chat/completions`；端口选择（默认 32124，否则范围内下一个可用）；为 models 与 chat  spawn `cursor-agent`。
- `extensions/cursor-acp/src/handler.ts`（或内联）— 从 messages 构建 prompt；将 stream-json 映射为 OpenAI 格式。
- `extensions/cursor-acp/src/models.ts`（或等价）— 执行 `cursor-agent models`、解析输出、可选短期 TTL 缓存。
- `extensions/cursor-acp/README.md` — 安装、前置条件（`cursor-agent`、Node）、认证（`cursor-agent login`）、使用说明。

以上均在 **openclaw** 仓库中实现。本规格仓库（openclaw-cursor）仅包含 `specs/cursor-acp-plugin.md`。

### 核心（OpenClaw）

- **v1 无需修改**——若插件自包含（仅注册 provider、启动代理，不新增核心 provider 类型）。若后续发现或认证需要核心支持（如 `cursor-agent` 路径的环境变量），可在后续迭代中补充并在此文档中说明。

## 验收标准

1. **安装与启用：** 用户可安装并启用插件（如从工作区或 npm）；OpenClaw 将 `cursor-acp` 列为可用 provider。
2. **认证：** 若用户未执行 `cursor-agent login`，在列出模型或完成对话时，插件或代理返回明确错误（如「请先执行 `cursor-agent login` 以使用 Cursor ACP」）。
3. **模型：** 模型列表由 `cursor-agent models` 填充（可带短期缓存）；失败时使用已有配置中的模型列表（若有）。
4. **对话：** 用户可选择如 `cursor-acp/auto`（或 `cursor-agent models` 中的其他 id）并发送对话请求；OpenClaw 将请求发往代理；代理 spawn `cursor-agent` 并返回 OpenAI 格式的流式与非流式响应。
5. **端口：** 代理默认监听 32124；若端口被占用，在约定范围内使用下一个可用端口，且插件配置/baseUrl 反映实际 URL。
6. **文档：** 插件内 README 说明对 `cursor-agent`、Node 18+ 的依赖，以及使用前需执行 `cursor-agent login`。

---

*本规格位于 openclaw-cursor 工作区的 `specs/` 下。实现应在 openclaw 仓库的 `extensions/cursor-acp/` 中完成。*
