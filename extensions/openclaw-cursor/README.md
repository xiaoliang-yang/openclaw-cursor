# OpenClaw Cursor Provider

让 OpenClaw 复用 Cursor 订阅作为 LLM 提供商。

## 功能特点

- **动态模型发现**: 自动获取 Cursor 中所有可用模型（40+）
- **本地代理**: 提供 OpenAI 兼容的 HTTP API
- **自动生命周期管理**: 插件激活时启动代理，停用时关闭
- **成本追踪**: 模型使用成本设为 0（复用 Cursor 订阅）
- **默认使用 Auto**: Cursor 自动选择最适合的模型

## 安装

### 前提条件

1. 安装 cursor-agent CLI:
```bash
npm install -g cursor-agent
```

2. 登录 Cursor:
```bash
cursor-agent login
```

### 安装插件

1. 构建插件:
```bash
cd extensions/openclaw-cursor
npm install
npm run build
```

2. 安装到 OpenClaw:
```bash
openclaw plugin install /path/to/openclaw-cursor
```

## 使用

### 配置 Provider

```bash
openclaw onboard
# 选择 "Cursor (复用订阅)" -> "本地代理"
```

### 使用模型

```bash
# 使用默认模型 (Auto)
openclaw agent "你好"

# 指定特定模型
openclaw agent --model cursor/cursor-opus-4.6-thinking "你好"

# 查看可用模型
openclaw models list
```

## 可用模型

所有 Cursor 中可用的模型都会被自动发现，包括:

- `cursor/cursor-auto` (默认) - Cursor 自动选择
- `cursor/cursor-composer-1.5` - Composer 1.5
- `cursor/cursor-opus-4.6-thinking` - Claude 4.6 Opus (Thinking)
- `cursor/cursor-sonnet-4.6` - Claude 4.6 Sonnet
- `cursor/cursor-gpt-5.3-codex` - GPT-5.3 Codex
- `cursor/cursor-gemini-3.1-pro` - Gemini 3.1 Pro
- ... 等 40+ 模型

## 配置

### 环境变量

- `CURSOR_ACP_HOST`: 代理服务器主机 (默认: 127.0.0.1)
- `CURSOR_ACP_PORT`: 代理服务器端口 (默认: 32124)

### 示例

```bash
export CURSOR_ACP_PORT=8080
openclaw agent "你好"
```

## 架构

```
OpenClaw Agent Runner
       │
       ▼
Local Proxy (127.0.0.1:32124) - OpenAI Compatible API
       │
       ▼
cursor-agent CLI
       │
       ▼
Cursor API (Internal)
```

## 开发

### 构建

```bash
npm run build
```

### 测试

```bash
npm test
```

### 开发模式

```bash
npm run dev
```

## 故障排除

### 代理启动失败

检查端口是否被占用:
```bash
lsof -i :32124
```

更换端口:
```bash
export CURSOR_ACP_PORT=8080
```

### 模型获取失败

确保 cursor-agent 已登录:
```bash
cursor-agent login
```

### 连接被拒绝

确保插件已正确激活:
```bash
openclaw plugin list
# 确认 openclaw-cursor 状态为 active
```

## 技术细节

### 模型元数据映射

由于 Cursor 提供 40+ 模型，使用模式匹配自动分配元数据:

| 模型系列 | Context Window | Max Tokens | Reasoning |
|---------|---------------|-----------|-----------|
| auto | 200000 | 8192 | false |
| composer-* | 200000 | 8192 | true |
| gpt-5.3-* | 200000 | 8192 | true |
| gpt-5.2-* | 128000 | 4096 | false |
| opus-4.* | 200000 | 8192 | true |
| sonnet-4.* | 200000 | 8192 | false |
| gemini-3.* | 1000000 | 8192 | false |
| kimi-* | 256000 | 8192 | true |
| 其他 | 128000 | 4096 | false |

## License

MIT
