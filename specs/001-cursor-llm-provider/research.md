# Research: Cursor LLM Provider 插件

**Branch**: `001-cursor-llm-provider` | **Date**: 2026-03-04

## 1. Provider 命名

- **决策**: `cursor-acp`
- **理由**: 与 Cursor 的 Agent Control Protocol (ACP) 命名一致；与 OpenClaw 现有 provider id 风格一致（如 `copilot-proxy`、`github-copilot`）
- **替代方案**: `cursor-proxy`（过于通用）、`cursor-llm`（不够具体）

## 2. 端口策略

- **决策**: 默认端口 32124，冲突时在 32124–32279 范围内自动选择下一个可用端口
- **理由**: 与 opencode-cursor 一致，避免与常用服务冲突（32124 不在常见端口范围内）
- **替代方案**: 随机高端口（不利于配置稳定性）、固定端口（不够灵活）

## 3. 认证方式

- **决策**: v1 仅依赖 `cursor-agent login`，插件不实现自有 OAuth
- **理由**: 简洁优先；cursor-agent 已有完整认证流程，插件只需检查认证状态（如执行 `cursor-agent models` 是否成功）
- **替代方案**: 插件内 spawn `cursor-agent login`（v2 可选）

## 4. 模型发现

- **决策**: 按需发现 + 短期缓存（TTL 5 分钟）；失败时回退到配置中已有列表
- **理由**: 平衡实时性与性能；cursor-agent models 调用有一定开销，5 分钟缓存在模型列表变化不频繁的场景下合理
- **替代方案**: 启动时一次性加载（不够灵活）、每次请求都调用（开销过大）

## 5. 运行时环境

- **决策**: Node.js 18+ 的 `http` 模块
- **理由**: OpenClaw 默认 Node 环境，无需额外依赖；http 模块足以处理本地代理场景
- **替代方案**: Bun（v2 可选优化）、Express（额外依赖不必要）

## 6. cursor-agent CLI 交互模式

- **决策**: 对每次对话请求 spawn 新的 cursor-agent 进程
- **理由**: cursor-agent 设计为一次性命令行工具，spawn 模式与其设计一致；避免长连接状态管理复杂性
- **参数约定**:
  - 列出模型: `cursor-agent models`
  - 对话: `cursor-agent --print --output-format stream-json --stream-partial-output --workspace <dir> --model <model>`
  - prompt 通过 stdin 传入，stdout 输出 stream-json 行

## 7. 流式响应映射

- **决策**: 将 cursor-agent 的 stream-json 行映射为 OpenAI SSE 格式
- **理由**: OpenClaw 期望 OpenAI 兼容的 SSE 流式响应；cursor-agent 的 stream-json 每行一个 JSON 对象，可逐行解析并转换
- **替代方案**: 缓冲全部响应后一次性返回（延迟过大，不适合长回复）

## 8. 测试策略

- **决策**: vitest + cursor-agent mock
- **理由**: 测试必须可在无 Cursor 订阅环境下运行；通过 mock cursor-agent 的 stdin/stdout 行为验证映射逻辑
- **替代方案**: 真实 cursor-agent 端到端测试（仅作为可选的手动验证）
