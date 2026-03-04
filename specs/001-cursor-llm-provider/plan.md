# Implementation Plan: Cursor LLM Provider 插件

**Branch**: `001-cursor-llm-provider` | **Date**: 2026-03-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-cursor-llm-provider/spec.md`
**参考文档**: [cursor-acp-plugin.md](../cursor-acp-plugin.md)

## Summary

构建独立的 OpenClaw 插件（provider id: `cursor-acp`），通过本地 HTTP 代理提供 OpenAI 兼容 API，将请求经 cursor-agent CLI 转发至 Cursor 后端，使用户可复用 Cursor 订阅作为 LLM 提供商。

## Technical Context

**Language/Version**: TypeScript / Node.js 18+
**Primary Dependencies**: OpenClaw 插件 SDK (`registerProvider`)、Node.js `http` 模块、`child_process`（spawn cursor-agent）
**Storage**: N/A（无持久化存储；模型列表仅内存短期缓存 TTL 5 分钟）
**Testing**: vitest（单元 + 集成测试，cursor-agent 通过 mock 替代）
**Target Platform**: macOS / Linux（Cursor 支持的桌面平台）
**Project Type**: OpenClaw 插件（library + local HTTP service）
**Performance Goals**: 代理启动 + 首次补全响应 < 30 秒；代理自身延迟 < 100ms（不含 cursor-agent 处理时间）
**Constraints**: 不存储用户凭证或提示内容；不修改 OpenClaw 核心代码
**Scale/Scope**: 单用户本地使用；支持多个并发 OpenClaw 客户端连接同一代理

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 状态 | 说明 |
|------|------|------|
| I. 插件独立性 | ✅ 通过 | 作为独立包，通过 SDK 注册，不修改核心 |
| II. 协议兼容性 | ✅ 通过 | 严格实现 OpenAI 兼容 API |
| III. 测试优先 | ✅ 通过 | 计划使用 vitest + cursor-agent mock |
| IV. 错误透明 | ✅ 通过 | 专门的错误类型和用户指引已在 spec 中定义 |
| V. 简洁优先 | ✅ 通过 | v1 仅实现核心功能，tool calling 等标记为后续 |

## Project Structure

### Documentation (this feature)

```text
specs/001-cursor-llm-provider/
├── plan.md              # 本文件
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── openai-compat.md # OpenAI 兼容 API 契约
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
extensions/cursor-acp/
├── package.json
├── openclaw.plugin.json
├── index.ts                  # 插件入口：注册 provider、auth、启动代理
├── src/
│   ├── proxy-server.ts       # HTTP 代理服务：端口选择、路由
│   ├── handler.ts            # messages → prompt 构建、stream-json → OpenAI 格式映射
│   └── models.ts             # cursor-agent models 执行、解析、TTL 缓存
├── tests/
│   ├── unit/
│   │   ├── handler.test.ts
│   │   └── models.test.ts
│   └── integration/
│       └── proxy-server.test.ts
└── README.md
```

**Structure Decision**: 采用 OpenClaw 插件标准结构（extensions/ 目录），与参考文档 cursor-acp-plugin.md 中建议的文件布局一致。本规格仓库（openclaw-cursor）仅包含规格文档，实际代码在 openclaw 仓库的 `extensions/cursor-acp/` 中实现。

## Complexity Tracking

无违规，无需复杂度追踪。
