# 任务列表：Cursor LLM Provider 插件

**输入**：设计文档来自 `/specs/001-cursor-llm-provider/`
**前置条件**：plan.md、spec.md、research.md、data-model.md、contracts/openai-compat.md、quickstart.md

**测试**：已包含 — spec.md 指定使用 vitest + cursor-agent mock 的测试策略。

**组织方式**：任务按用户故事分组，便于各故事独立实现与测试。

## 格式：`[ID] [P?] [Story] 描述`

- **[P]**：可并行执行（不同文件、无依赖）
- **[Story]**：任务所属用户故事（如 US1、US2、US3）
- 描述中需包含具体文件路径

## 路径约定

- **插件根目录**：`extensions/cursor-acp/`
- **源码**：`extensions/cursor-acp/src/`
- **测试**：`extensions/cursor-acp/tests/`

---

## 阶段 1：搭建（共享基础设施）

**目的**：项目初始化、插件脚手架与依赖安装

- [X] T001 按 plan.md 创建插件目录结构（`extensions/cursor-acp/`、`extensions/cursor-acp/src/`、`extensions/cursor-acp/tests/unit/`、`extensions/cursor-acp/tests/integration/`）
- [X] T002 在 `extensions/cursor-acp/package.json` 初始化 Node.js 项目（TypeScript、Node 18+、vitest 作为 devDependency）
- [X] T003 [P] 在 `extensions/cursor-acp/tsconfig.json` 创建 `tsconfig.json`，启用 strict 模式，target ES2022
- [X] T004 [P] 在 `extensions/cursor-acp/openclaw.plugin.json` 创建 `openclaw.plugin.json`，provider id 为 `cursor-acp`
- [X] T005 [P] 按 quickstart.md 在 `extensions/cursor-acp/README.md` 编写安装与使用说明

---

## 阶段 2：基础（阻塞性前置条件）

**目的**：所有用户故事依赖的核心类型、错误处理与 cursor-agent 交互层

**⚠️ 关键**：本阶段完成前不得开始任何用户故事

- [X] T006 在 `extensions/cursor-acp/src/types.ts` 定义共享 TypeScript 类型（ProxyServer、ModelCache、Model、ChatCompletionRequest、Message、ProviderConfig、错误类型），符合 data-model.md
- [X] T007 在 `extensions/cursor-acp/src/cursor-agent.ts` 实现 cursor-agent CLI 检测与 spawn 工具 — 包含：在 PATH 中定位二进制、按 contracts/openai-compat.md CLI 约定正确传参 spawn、stdin/stdout 处理、退出码到错误的映射
- [X] T008 [P] 在 `extensions/cursor-acp/src/errors.ts` 实现自定义错误类（CursorAgentNotFoundError、CursorNotAuthenticatedError、CursorAgentFailedError、PortConflictError），符合 spec.md FR-005 与 contracts 错误码

**检查点**：基础就绪 — cursor-agent 交互层与共享类型可供所有故事使用

---

## 阶段 3：用户故事 2 — 配置并运行本地代理（优先级 P2，作为 US1 前置先实现）🎯 MVP 基础

**目标**：用户启动插件后，本地 HTTP 服务启动并暴露 OpenAI 兼容 API；服务绑定可配置的 host/port，端口冲突时自动回退。

**独立测试**：用默认或自定义配置启动代理；调用健康检查或模型端点；收到有效响应。

### 用户故事 2 的测试

- [X] T009 [P] [US2] 在 `extensions/cursor-acp/tests/unit/proxy-server.test.ts` 编写代理服务启停与端口选择逻辑的单元测试 — mock `net` 模拟端口冲突，验证在 32124–32279 范围内的回退
- [X] T010 [P] [US2] 在 `extensions/cursor-acp/tests/integration/proxy-server.test.ts` 编写代理 HTTP 生命周期的集成测试 — 启动服务、用 mock cursor-agent 请求 GET /v1/models、验证 OpenAI 格式 JSON 响应、停止服务

### 用户故事 2 的实现

- [X] T011 [US2] 在 `extensions/cursor-acp/src/models.ts` 实现模型发现与 TTL 缓存 — spawn `cursor-agent models`，解析输出（每行一个模型，`id` 或 `id - displayName`），按 data-model.md ModelCache 实体实现 5 分钟 TTL 缓存
- [X] T012 [US2] 在 `extensions/cursor-acp/src/proxy-server.ts` 实现 HTTP 代理服务 — 使用 Node.js `http.createServer`，路由 GET `/v1/models` 与 POST `/v1/chat/completions`，绑定可配置 host/port（默认 127.0.0.1:32124），按 research.md 决策 #2 在冲突时在 32124–32279 内自动选择下一可用端口
- [X] T013 [US2] 在 `extensions/cursor-acp/index.ts` 实现插件入口 — 使用 `registerProvider` 注册 id `cursor-acp`，插件激活时启动代理服务，从缓存注册模型，向 OpenClaw 暴露 baseUrl

**检查点**：代理服务可启动、响应 /v1/models，并注册为 OpenClaw 提供商

---

## 阶段 4：用户故事 1 — 使用 OpenClaw + Cursor 作为 LLM（优先级 P1，核心价值）🎯 MVP

**目标**：OpenClaw 向代理发送聊天补全请求；代理经 cursor-agent 转发至 Cursor，并返回 OpenAI 兼容响应（流式与非流式）。

**独立测试**：启动代理，通过 curl/测试客户端发送聊天补全请求；收到来自 Cursor 的补全响应。

### 用户故事 1 的测试

- [X] T014 [P] [US1] 在 `extensions/cursor-acp/tests/unit/handler.test.ts` 编写请求处理器的消息转 prompt 与 stream-json 转 OpenAI 格式的单元测试 — mock cursor-agent stdin/stdout，验证 SSE 输出符合 contracts/openai-compat.md
- [X] T015 [P] [US1] 在 `extensions/cursor-acp/tests/unit/models.test.ts` 编写模型 ID 前缀剥离（`cursor-acp/auto` → `auto`）的单元测试

### 用户故事 1 的实现

- [X] T016 [US1] 在 `extensions/cursor-acp/src/handler.ts` 实现请求处理 — 解析 ChatCompletionRequest 体、校验必填字段（model、messages）、去掉 model id 的 `cursor-acp/` 前缀、从 messages 数组构建 prompt 文本、spawn `cursor-agent --print --output-format stream-json --stream-partial-output --workspace <dir> --model <model>` 并将 prompt 写入 stdin
- [X] T017 [US1] 在 `extensions/cursor-acp/src/handler.ts` 实现 stream-json 到 OpenAI SSE 的映射 — 逐行读取 cursor-agent stdout，将每行 JSON 转为 `data: {...}\n\n` SSE 块，符合 contracts/openai-compat.md 流式格式，以 `data: [DONE]\n\n` 结尾
- [X] T018 [US1] 在 `extensions/cursor-acp/src/handler.ts` 实现非流式响应组装 — 缓冲全部 cursor-agent 输出，按 contracts/openai-compat.md 非流式格式组装单次 ChatCompletion JSON（choices、usage 填 0、finish_reason）
- [X] T019 [US1] 在 `extensions/cursor-acp/src/proxy-server.ts` 将 handler 接入代理路由 — 将 POST `/v1/chat/completions` 接到 handler，设置正确 Content-Type（`application/json` 或 `text/event-stream`）

**检查点**：完整聊天补全流程可用 — OpenClaw 可将 Cursor 作为 LLM 提供商使用

---

## 阶段 5：用户故事 3 — Cursor 或 CLI 不可用时的优雅处理（优先级 P3）

**目标**：当 Cursor 不可用、cursor-agent 缺失或认证无效时，用户看到清晰、可操作的错误信息，而非静默失败或通用错误。

**独立测试**：在 PATH 中无 cursor-agent 或认证无效时运行代理；验证错误响应包含具体指引。

### 用户故事 3 的测试

- [X] T020 [P] [US3] 在 `extensions/cursor-acp/tests/unit/handler.test.ts` 编写错误场景单元测试 — cursor-agent 未找到（503）、认证失败（401）、进程异常退出（502）、畸形请求（400）；验证错误响应 JSON 符合 contracts/openai-compat.md 错误格式

### 用户故事 3 的实现

- [X] T021 [US3] 在 `extensions/cursor-acp/src/proxy-server.ts` 增加代理启动时的 cursor-agent 可用性检查 — 启动时尝试 `cursor-agent models`，不可用时记录警告但不阻塞启动
- [X] T022 [US3] 在 `extensions/cursor-acp/src/handler.ts` 实现错误响应格式化 — CursorAgentNotFoundError → 503、code `cursor_agent_not_found`，CursorNotAuthenticatedError → 401、code `cursor_not_authenticated`，CursorAgentFailedError → 502、code `cursor_agent_failed`，校验错误 → 400；均符合 contracts/openai-compat.md 错误格式
- [X] T023 [US3] 在 `extensions/cursor-acp/src/proxy-server.ts` 处理并发请求边界 — 确保多个并发请求各自 spawn 独立 cursor-agent 进程；代理关闭时若有进行中请求则终止子进程并返回连接错误
- [X] T024 [US3] 在 `extensions/cursor-acp/src/proxy-server.ts` 增加端口冲突错误处理 — 若 32124–32279 全部被占用，抛出 PortConflictError，消息中明确说明尝试的端口范围

**检查点**：所有错误场景均返回符合 spec.md 验收标准的清晰、可操作消息

---

## 阶段 6：收尾与横切关注点

**目的**：最终验证、文档与收尾

- [X] T025 [P] 按 quickstart.md 更新 `extensions/cursor-acp/README.md`，补充完整配置说明与故障排查表
- [X] T026 [P] 在 `extensions/cursor-acp/package.json` 添加 npm 脚本 — `build`、`test`、`lint`、`dev`
- [X] T027 在 `extensions/cursor-acp/` 下运行全部测试（`npm test`）并修复失败
- [ ] T028 执行 quickstart.md 验证 — 按快速上手指南手动走通端到端流程
- [ ] T029 验证 spec.md 中的成功标准 SC-001 至 SC-004

---

## 依赖与执行顺序

### 阶段依赖

- **搭建（阶段 1）**：无依赖，可立即开始
- **基础（阶段 2）**：依赖搭建完成 — 阻塞所有用户故事
- **用户故事 2（阶段 3）**：依赖基础阶段 — 代理服务需先于聊天补全存在
- **用户故事 1（阶段 4）**：依赖基础 + US2（需要运行中的代理路由请求）
- **用户故事 3（阶段 5）**：依赖基础 + US2 + US1（错误处理包装既有功能）
- **收尾（阶段 6）**：依赖所有用户故事完成

### 用户故事依赖

- **用户故事 2（P2）**：最先实现 — 代理服务是所有故事的基础
- **用户故事 1（P1）**：依赖 US2 — 需要运行中的代理处理聊天补全
- **用户故事 3（P3）**：可与 US1 部分并行（错误类型独立），但 handler 内错误处理依赖 US1 的 handler 已存在

### 各用户故事内部

- 测试必须先写且先失败再实现
- 类型/模型先于服务
- 服务先于路由接入
- 核心实现先于边界情况

### 并行机会

- **阶段 1**：T003、T004、T005 可并行
- **阶段 2**：T008 可与 T006 并行（errors.ts 与 types.ts 独立）
- **阶段 3（US2）**：T009、T010 可并行（单元与集成测试文件不同）
- **阶段 4（US1）**：T014、T015 可并行（不同测试文件）
- **阶段 6**：T025、T026 可并行

---

## 并行示例：用户故事 2

```text
# US2 测试可一起启动：
任务：T009「在 tests/unit/proxy-server.test.ts 的代理服务单元测试」
任务：T010「在 tests/integration/proxy-server.test.ts 的代理服务集成测试」

# 然后按顺序实现：
任务：T011「在 src/models.ts 的模型发现与缓存」
任务：T012「在 src/proxy-server.ts 的 HTTP 代理服务」（依赖 T011）
任务：T013「在 index.ts 的插件入口」（依赖 T012）
```

## 并行示例：用户故事 1

```text
# US1 测试可一起启动：
任务：T014「在 tests/unit/handler.test.ts 的 handler 单元测试」
任务：T015「在 tests/unit/models.test.ts 的模型 ID 前缀测试」

# 然后按顺序实现：
任务：T016「在 src/handler.ts 的请求处理」
任务：T017「在 src/handler.ts 的 stream-json 转 SSE 映射」（依赖 T016）
任务：T018「在 src/handler.ts 的非流式响应组装」（依赖 T016）
任务：T019「在 src/proxy-server.ts 将 handler 接入代理路由」（依赖 T016–T018）
```

---

## 实现策略

### MVP 优先（用户故事 2 + 用户故事 1）

1. 完成阶段 1：搭建
2. 完成阶段 2：基础（关键 — 阻塞所有故事）
3. 完成阶段 3：用户故事 2 — 代理服务运行
4. 完成阶段 4：用户故事 1 — 聊天补全可用
5. **暂停并验证**：按 quickstart.md 做端到端测试
6. 若就绪则可部署/演示 — 用户已可将 Cursor 作为 LLM 提供商使用

### 增量交付

1. 搭建 + 基础 → 基础就绪
2. 加入用户故事 2 → 代理启动并服务 /v1/models → 验证
3. 加入用户故事 1 → 聊天补全可用 → 验证（MVP）
4. 加入用户故事 3 → 错误处理完善 → 验证
5. 收尾 → 文档、测试通过、成功标准达成

### 并行团队策略

多人协作时：

1. 团队一起完成搭建 + 基础
2. 基础完成后：
   - 开发者 A：用户故事 2（代理服务）
   - 开发者 B：用户故事 3 的错误类型与测试桩（可在 US1 前开始）
3. US2 完成后：
   - 开发者 A：用户故事 1（handler + 补全）
   - 开发者 B：用户故事 3 的错误处理集成
4. 各故事集成并做最终收尾

---

## 说明

- [P] 任务 = 不同文件、无依赖
- [Story] 标签将任务映射到具体用户故事便于追溯
- US2 虽优先级较低但先于 US1 实现，因其为前置条件
- 测试中所有 cursor-agent 交互均 mock — 无需真实 Cursor 订阅
- 插件遵循 OpenClaw 插件标准结构，位于 `extensions/cursor-acp/`
- 每完成一个任务或逻辑组即可提交
- 可在任意检查点暂停，独立验证该故事
