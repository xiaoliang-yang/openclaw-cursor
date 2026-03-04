# Data Model: Cursor LLM Provider 插件

**Branch**: `001-cursor-llm-provider` | **Date**: 2026-03-04

## 实体

### ProxyServer

本地 HTTP 代理服务实例。

| 字段 | 类型 | 说明 |
|------|------|------|
| host | string | 绑定地址，默认 `127.0.0.1` |
| port | number | 监听端口，默认 32124 |
| portRange | [number, number] | 自动选择范围 [32124, 32279] |
| status | enum | `stopped` / `starting` / `running` / `error` |

**状态转换**:
- `stopped` → `starting`（调用 start）
- `starting` → `running`（端口绑定成功）
- `starting` → `error`（所有端口均被占用）
- `running` → `stopped`（调用 stop 或进程退出）

### ModelCache

模型列表的内存缓存。

| 字段 | 类型 | 说明 |
|------|------|------|
| models | Model[] | 缓存的模型列表 |
| cachedAt | number | 缓存时间戳（ms） |
| ttl | number | 缓存有效期，默认 300000（5 分钟） |

**验证规则**:
- `Date.now() - cachedAt < ttl` 时缓存有效
- 缓存过期或为空时重新调用 `cursor-agent models`

### Model

单个模型的描述。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 模型标识（如 `auto`、`claude-sonnet-4-20250514`） |
| displayName | string? | 可选的展示名称 |
| ownedBy | string | 固定为 `cursor` |

### ChatCompletionRequest

转发给 cursor-agent 的对话请求。

| 字段 | 类型 | 说明 |
|------|------|------|
| model | string | 模型 id（去掉 `cursor-acp/` 前缀后传给 cursor-agent） |
| messages | Message[] | 对话消息列表 |
| stream | boolean | 是否流式响应，默认 false |

### Message

对话中的单条消息。

| 字段 | 类型 | 说明 |
|------|------|------|
| role | enum | `system` / `user` / `assistant` |
| content | string | 消息内容 |

### ProviderConfig

OpenClaw 提供商配置。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 固定为 `cursor-acp` |
| baseUrl | string | 代理 URL（如 `http://127.0.0.1:32124/v1`） |
| api | string | 固定为 `openai-completions` |
| models | Model[] | 可用模型列表 |

## 关系

```
ProviderConfig 1──1 ProxyServer
ProxyServer 1──1 ModelCache
ModelCache 1──* Model
ProxyServer ──> ChatCompletionRequest ──> cursor-agent (外部)
```
