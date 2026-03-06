# OpenClaw Cursor Provider 插件

🦞 让 OpenClaw 使用你的 Cursor 订阅作为 LLM 提供商。

## 简介

本插件为 OpenClaw 提供 Cursor LLM 支持，让你可以直接在 OpenClaw 中使用 Cursor 订阅，无需额外购买模型 API。

**工作原理**：
- 本地 HTTP 代理提供 OpenAI 兼容 API
- 通过 `cursor-agent` CLI 将请求转发给 Cursor
- 自动发现可用模型并缓存

## 快速开始

### 前置条件

- Node.js 18+
- cursor-agent CLI（并登录）
- OpenClaw 已安装

### 一键安装

```bash
git clone <this-repo>
cd openclaw-cursor
./install.sh
```

安装完成后，重启 Gateway：

```bash
openclaw gateway restart
```

## 使用指南

### 配置认证

#### 方式一：交互式配置（推荐）

```bash
openclaw models auth login --provider cursor
```

按照提示完成：
1. 启动本地代理服务器
2. 自动获取可用模型列表
3. 配置认证信息

#### 方式二：手动配置

编辑 `~/.openclaw/openclaw.json`，添加：

```json
{
  "models": {
    "providers": {
      "cursor": {
        "baseUrl": "http://127.0.0.1:32124/v1",
        "apiKey": "cursor-proxy",
        "api": "openai-completions",
        "models": [
          { "id": "auto", "name": "Auto", "reasoning": false, "input": ["text", "image"], "contextWindow": 200000, "maxTokens": 8192 },
          { "id": "composer-1.5", "name": "Composer 1.5", "reasoning": true, "input": ["text", "image"], "contextWindow": 200000, "maxTokens": 8192 }
        ]
      }
    }
  }
}
```

### 使用模型

#### 设置默认模型

```bash
# 使用 Auto（Cursor 自动选择，推荐）
openclaw models set cursor/auto

# 使用特定模型
openclaw models set cursor/composer-1.5
openclaw models set cursor/opus-4.6
openclaw models set cursor/gpt-5.3-codex
```

#### 在 TUI 中使用

1. 进入 TUI：`openclaw tui`
2. 使用命令：`/models`
3. 选择 `cursor` provider
4. 选择想要的模型（如 `auto`, `composer-1.5`, `opus-4.6` 等）

### 可用模型

| 模型 ID | 名称 | 特点 |
|---------|------|------|
| `auto` | Auto | Cursor 自动选择（推荐） |
| `composer-1.5` | Composer 1.5 | 高级代码生成 |
| `composer-1` | Composer 1 | 代码生成 |
| `opus-4.6` | Claude 4.6 Opus | 最强推理能力 |
| `opus-4.6-thinking` | Claude 4.6 Opus (Thinking) | 带思考过程 |
| `sonnet-4.6` | Claude 4.6 Sonnet | 平衡性能 |
| `gpt-5.3-codex` | GPT-5.3 Codex | OpenAI 代码模型 |
| `gpt-5.3-codex-fast` | GPT-5.3 Codex Fast | 快速响应 |
| `gemini-3.1-pro` | Gemini 3.1 Pro | Google 模型 |
| `kimi-k2.5` | Kimi K2.5 | Moonshot 模型 |
| `grok` | Grok | xAI 模型 |

**查看完整列表**：运行 `cursor-agent models`

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `CURSOR_ACP_HOST` | 代理服务器主机 | `127.0.0.1` |
| `CURSOR_ACP_PORT` | 代理服务器端口 | `32124` |

## 故障排除

### 模型未找到错误

**现象**：`Model 'xxx' not available`

**解决**：
- 确认 cursor-agent 已登录：`cursor-agent login`
- 重启 Gateway：`openclaw gateway restart`
- 检查代理是否运行：`curl http://127.0.0.1:32124/v1/models`

### 代理端口被占用

**现象**：启动失败或端口错误

**解决**：
```bash
# 检查端口占用
lsof -i :32124

# 杀死占用进程或更换端口
export CURSOR_ACP_PORT=32125
openclaw gateway restart
```

### 配置未生效

**解决**：
```bash
# 清除缓存配置
rm ~/.openclaw/agents/main/agent/models.json

# 重新认证
openclaw models auth login --provider cursor
```

### cursor-agent 未找到

```bash
npm install -g cursor-agent
cursor-agent login
```

### 模型列表为空

```bash
# 检查 cursor-agent 是否正常工作
cursor-agent models
```

## 技术细节

- **代理服务器**：本地 HTTP 代理，将 OpenAI 兼容 API 转换为 cursor-agent 调用
- **认证方式**：Token 认证（复用 cursor-agent 的登录状态）
- **模型 ID 格式**：直接使用 cursor-agent 返回的原始 ID（如 `auto`, `composer-1.5`）
- **Provider ID**：`cursor`（在 OpenClaw 中使用 `cursor/模型ID` 格式）

## 注意事项

1. 需要有效的 Cursor 订阅
2. 模型成本设置为 0（复用 Cursor 订阅额度）
3. 首次使用需要等待代理服务器启动（约 1-2 秒）
4. 代理服务器随 OpenClaw Gateway 启动/停止

## 文档

- [快速上手](specs/001-cursor-llm-provider/quickstart.md) - 详细安装指南
- [设计规格](specs/cursor-acp-plugin.md) - 完整技术规格

## 许可证

MIT

## 贡献

欢迎提交 Issue 和 PR！
