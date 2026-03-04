# 快速上手：Cursor LLM Provider 插件

**Branch**: `001-cursor-llm-provider` | **Date**: 2026-03-04

## 前置条件

1. **Node.js 18+** 已安装
2. **cursor-agent** CLI 已安装且在 PATH 中
3. 已执行 `cursor-agent login` 完成 Cursor 认证
4. **OpenClaw** 已安装

## 安装插件

### 步骤 1：将插件放入 OpenClaw 扩展目录

```bash
# 方式 A：若本仓库即为 OpenClaw 仓库，插件已在 extensions/cursor-acp，无需复制，直接进入步骤 2

# 方式 B：若插件在单独仓库，复制到 OpenClaw 的 extensions 目录
git clone <openclaw-cursor-repo> /tmp/openclaw-cursor
cp -r /tmp/openclaw-cursor/extensions/cursor-acp <openclaw 仓库根目录>/extensions/
```

### 步骤 2：安装依赖并编译

```bash
cd <openclaw>/extensions/cursor-acp
npm install
npm run build
```

`npm run build` 会生成 `dist/`，插件入口为 `dist/index.js`，OpenClaw 加载插件需要该目录存在。

### 步骤 3：在 OpenClaw 中启用插件并配置

在 OpenClaw 的配置中注册 `cursor-acp` 提供商（具体配置方式以 OpenClaw 文档为准）。插件被加载后会自动调用 `registerProvider()` 与 `activate()`，从而启动本地 HTTP 代理。

代理的 host/port 可由环境变量在**启动 OpenClaw 之前**指定（端口冲突时会在 32124–32279 内自动选择，实际端口以代理启动日志为准）：

```bash
export CURSOR_ACP_HOST=127.0.0.1
export CURSOR_ACP_PORT=32124
# 然后启动 OpenClaw
```

若通过 OpenClaw 的配置文件指定 baseUrl，请与代理实际监听地址一致；若端口被自动更换，需相应修改 baseUrl（例如 `http://127.0.0.1:32125/v1`）。

## 使用

### 1. 启动代理（由 OpenClaw 自动完成）

在 OpenClaw 中启用 `cursor-acp` 插件后，OpenClaw 会加载插件并调用 `activate()`，本地 HTTP 代理随之启动。**无需**单独执行 `node dist/index.js`（该命令仅加载模块，不会启动 HTTP 服务）；`npm run dev` 仅用于 TypeScript 监听编译，不会启动代理。

代理启动后将会：
- 在配置的 host/port 上监听（默认 http://127.0.0.1:32124，冲突时在 32124–32279 内自动选择）
- 通过 `cursor-agent models` 发现可用模型
- 暴露 OpenAI 兼容 API

### 2. 验证代理运行

代理启动后（默认端口 32124），可用：

```bash
curl http://127.0.0.1:32124/v1/models
```

若端口已自动更换，请以代理启动日志中的地址为准，例如 `curl http://127.0.0.1:32125/v1/models`。

响应示例：

```json
{
  "object": "list",
  "data": [
    {"id": "auto", "object": "model", "owned_by": "cursor"},
    {"id": "claude-sonnet-4-20250514", "object": "model", "owned_by": "cursor"}
  ]
}
```

### 3. 选择模型

在 OpenClaw 中选择以 `cursor-acp/` 为前缀的模型，例如：
- `cursor-acp/auto`
- `cursor-acp/claude-sonnet-4-20250514`

### 4. 正常使用

像使用其他 LLM 提供商一样使用 OpenClaw，所有请求将通过本地代理转发至 Cursor。

## 故障排查

| 问题 | 解决方案 |
|------|----------|
| "cursor-agent 未找到" | 确认 cursor-agent 已安装并在 PATH 中 |
| "Cursor 未认证" | 执行 `cursor-agent login` |
| 端口被占用 | 代理自动选择 32124–32279 范围内的下一个可用端口 |
| 模型列表为空 | 检查 cursor-agent 是否正常工作：`cursor-agent models` |
| 代理无法启动 | 检查端口是否被占用：`lsof -i :32124` |
| OpenClaw 无法连接 | 确认代理已启动，baseUrl 与代理实际监听地址一致 |

## 配置

插件通过环境变量读取配置（需在启动 OpenClaw 之前设置）：

| 配置项 | 环境变量 | 默认值 | 说明 |
|--------|----------|--------|------|
| port | CURSOR_ACP_PORT | 32124 | 代理监听端口（冲突时在 32124–32279 内自动选择） |
| host | CURSOR_ACP_HOST | 127.0.0.1 | 代理绑定地址 |