# 快速上手：Cursor LLM Provider 插件

**Branch**: `001-cursor-llm-provider` | **Date**: 2026-03-04

## 前置条件

1. **Node.js 18+** 已安装
2. **cursor-agent** CLI 已安装且在 PATH 中（并执行 `cursor-agent login` 完成认证）
3. **OpenClaw** 已安装并初始化

## 安装（推荐：一键安装）

在项目根目录运行：

```bash
./install.sh
```

该脚本会自动完成：
- ✅ 检查前置条件（Node.js、cursor-agent、OpenClaw）
- ✅ 复制插件到 `~/.openclaw/extensions/cursor-acp`
- ✅ 安装依赖并编译
- ✅ 更新 `~/.openclaw/openclaw.json` 配置
- ✅ 设置 agent 认证配置

安装完成后，直接启动 OpenClaw 即可使用。

## 安装（手动）

如果一键安装脚本无法使用，可以手动安装：

### 步骤 1：复制插件

```bash
# 创建扩展目录
mkdir -p ~/.openclaw/extensions

# 复制插件
cp -r /path/to/openclaw-cursor/extensions/cursor-acp ~/.openclaw/extensions/
```

### 步骤 2：编译插件

```bash
cd ~/.openclaw/extensions/cursor-acp
npm install
npm run build
```

### 步骤 3：添加 OpenClaw 配置

编辑 `~/.openclaw/openclaw.json`，添加：

```json5
{
  models: {
    providers: {
      "cursor-acp": {
        baseUrl: "http://127.0.0.1:32124/v1",
        api: "openai-completions",
        models: [
          {
            id: "auto",
            name: "Cursor Auto",
            reasoning: false,
            input: ["text"],
            cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
            contextWindow: 200000,
            maxTokens: 8192
          },
          {
            id: "claude-sonnet-4-20250514",
            name: "Claude Sonnet",
            reasoning: true,
            input: ["text", "image"],
            cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
            contextWindow: 200000,
            maxTokens: 8192
          }
        ]
      }
    }
  },
  agents: {
    defaults: {
      models: {
        "cursor-acp/auto": { alias: "Cursor" },
        "cursor-acp/claude-sonnet-4-20250514": { alias: "Claude Sonnet" }
      }
    }
  },
  auth: {
    profiles: {
      "cursor-acp:default": {
        provider: "cursor-acp",
        mode: "api_key"
      }
    }
  }
}
```

### 步骤 4：添加 Agent 认证配置

编辑 `~/.openclaw/agents/main/agent/auth-profiles.json`，添加：

```json
{
  "profiles": {
    "cursor-acp:default": {
      "type": "api_key",
      "provider": "cursor-acp",
      "key": "dummy-key-for-local-proxy"
    }
  },
  "usageStats": {
    "cursor-acp:default": {
      "errorCount": 0,
      "lastUsed": 0
    }
  }
}
```

## 使用

### 1. 启动 OpenClaw

```bash
openclaw gateway
```

插件会自动启动 HTTP 代理（默认端口 32124），无需手动操作。

### 2. 验证代理运行

代理启动后，测试接口：

```bash
curl http://127.0.0.1:32124/v1/models
```

### 3. 在 OpenClaw 中切换模型

在聊天中使用命令：

```
/model cursor-acp/auto
```

或：

```
/model Cursor
```

可用模型：
- `cursor-acp/auto` (别名: Cursor) - Cursor 自动选择模型
- `cursor-acp/claude-sonnet-4-20250514` (别名: Claude Sonnet) - Claude Sonnet

## 故障排查

| 问题 | 解决方案 |
|------|----------|
| "cursor-agent 未找到" | 确认 cursor-agent 已安装并在 PATH 中 |
| "Cursor 未认证" | 执行 `cursor-agent login` |
| "No API key found for provider" | 运行安装脚本或手动添加 auth profile |
| 端口被占用 | 代理自动选择 32124–32279 范围内的下一个可用端口 |
| 模型列表为空 | 检查 cursor-agent 是否正常工作：`cursor-agent models` |
| OpenClaw 无法连接 | 确认代理已启动，baseUrl 与代理实际监听地址一致 |

## 配置

插件通过环境变量读取配置（需在启动 OpenClaw 之前设置）：

| 配置项 | 环境变量 | 默认值 | 说明 |
|--------|----------|--------|------|
| port | CURSOR_ACP_PORT | 32124 | 代理监听端口（冲突时在 32124–32279 内自动选择） |
| host | CURSOR_ACP_HOST | 127.0.0.1 | 代理绑定地址 |

## 卸载

如需卸载插件：

```bash
# 删除插件目录
rm -rf ~/.openclaw/extensions/cursor-acp

# 从配置中移除（手动编辑 ~/.openclaw/openclaw.json）
```
