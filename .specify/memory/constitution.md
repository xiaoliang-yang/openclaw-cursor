<!-- Sync Impact Report
Version change: 0.0.0 → 1.0.0 (initial)
Added sections: All (initial constitution)
Templates requiring updates: ⚠ spec-template.md (already Chinese), ✅ plan-template.md, ✅ tasks-template.md
Follow-up TODOs: None
-->

# OpenClaw Cursor 插件 Constitution

## Core Principles

### I. 插件独立性
插件必须作为独立包存在，不得修改 OpenClaw 核心代码。所有功能通过 OpenClaw 插件 SDK 注册，确保可独立安装、升级和卸载。

### II. 协议兼容性
代理必须严格实现 OpenAI 兼容 API（chat completions、models 端点），使 OpenClaw 无需任何适配即可使用。协议偏差必须记录并提供兼容映射。

### III. 测试优先
所有模块必须有对应测试。关键路径（请求转发、响应映射、错误处理）必须有集成测试覆盖。测试必须可在无 Cursor 订阅环境下通过 mock 运行。

### IV. 错误透明
系统必须提供清晰、可操作的错误信息。禁止静默失败或返回通用错误。所有外部依赖故障（cursor-agent 缺失、未认证、网络问题）必须有专门的错误类型和用户指引。

### V. 简洁优先
遵循 YAGNI 原则。v1 仅实现核心功能（代理转发、模型发现、认证检查）。Tool calling 等高级特性明确标记为后续迭代。

## 技术约束

- 运行时：Node.js 18+
- 外部依赖：cursor-agent CLI（用户自行安装）
- 默认端口：32124（冲突时自动选择 32124–32279 范围内可用端口）
- 认证：委托给 cursor-agent login，插件不存储凭证
- 文档语言：中文

## 开发工作流

- 所有规格文档使用中文编写
- 代码注释和 API 文档使用英文
- PR 必须验证 constitution 合规性
- 复杂度必须有正当理由

## Governance

本 Constitution 是项目的最高准则，优先于其他实践。修改 Constitution 需要文档记录、审批和迁移计划。所有 PR/评审必须验证合规性。

**Version**: 1.0.0 | **Ratified**: 2026-03-04 | **Last Amended**: 2026-03-04
