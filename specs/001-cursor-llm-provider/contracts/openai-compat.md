# API 契约：OpenAI 兼容代理接口

**Branch**: `001-cursor-llm-provider` | **Date**: 2026-03-04

## 端点

### GET /v1/models

列出可用模型。

**请求**: 无请求体

**响应**: `200 OK`

```json
{
  "object": "list",
  "data": [
    {
      "id": "auto",
      "object": "model",
      "created": 1709510400,
      "owned_by": "cursor"
    },
    {
      "id": "claude-sonnet-4-20250514",
      "object": "model",
      "created": 1709510400,
      "owned_by": "cursor"
    }
  ]
}
```

**错误响应**:

- `503 Service Unavailable`: cursor-agent 未安装或不在 PATH 中

```json
{
  "error": {
    "message": "cursor-agent 未找到，请确认已安装并在 PATH 中",
    "type": "dependency_error",
    "code": "cursor_agent_not_found"
  }
}
```

- `401 Unauthorized`: 用户未执行 cursor-agent login

```json
{
  "error": {
    "message": "Cursor 未认证，请先执行 `cursor-agent login`",
    "type": "auth_error",
    "code": "cursor_not_authenticated"
  }
}
```

---

### POST /v1/chat/completions

对话补全。

**请求**: `Content-Type: application/json`

```json
{
  "model": "auto",
  "messages": [
    { "role": "system", "content": "You are a helpful assistant." },
    { "role": "user", "content": "Hello" }
  ],
  "stream": false
}
```

**非流式响应**: `200 OK`

```json
{
  "id": "chatcmpl-xxx",
  "object": "chat.completion",
  "created": 1709510400,
  "model": "auto",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Hello! How can I help you?"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 0,
    "completion_tokens": 0,
    "total_tokens": 0
  }
}
```

**流式响应** (`"stream": true`): `200 OK`, `Content-Type: text/event-stream`

```
data: {"id":"chatcmpl-xxx","object":"chat.completion.chunk","created":1709510400,"model":"auto","choices":[{"index":0,"delta":{"role":"assistant","content":"Hello"},"finish_reason":null}]}

data: {"id":"chatcmpl-xxx","object":"chat.completion.chunk","created":1709510400,"model":"auto","choices":[{"index":0,"delta":{"content":"!"},"finish_reason":null}]}

data: {"id":"chatcmpl-xxx","object":"chat.completion.chunk","created":1709510400,"model":"auto","choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}

data: [DONE]
```

**错误响应**:

- `400 Bad Request`: 请求体格式错误或缺少必填字段
- `401 Unauthorized`: Cursor 未认证
- `503 Service Unavailable`: cursor-agent 不可用
- `502 Bad Gateway`: cursor-agent 进程异常退出

```json
{
  "error": {
    "message": "cursor-agent 进程异常退出 (exit code: 1)",
    "type": "proxy_error",
    "code": "cursor_agent_failed"
  }
}
```

## cursor-agent CLI 调用约定

### 列出模型

```bash
cursor-agent models
```

stdout 按行输出模型信息，每行格式为 `id` 或 `id - displayName`。

### 对话补全

```bash
cursor-agent --print --output-format stream-json --stream-partial-output \
  --workspace <dir> --model <model>
```

- prompt 通过 stdin 传入（从 messages 构建的文本）
- stdout 输出 stream-json 行，每行一个 JSON 对象
- 代理将这些行映射为 OpenAI SSE 或单次 JSON completion

## 模型 ID 映射

| OpenClaw 侧 | 代理侧 | cursor-agent 侧 |
|-------------|--------|-----------------|
| `cursor-acp/auto` | `auto` | `auto` |
| `cursor-acp/claude-sonnet-4-20250514` | `claude-sonnet-4-20250514` | `claude-sonnet-4-20250514` |

OpenClaw 配置中使用带 `cursor-acp/` 前缀的 id；代理在转发给 cursor-agent 前去掉前缀。
