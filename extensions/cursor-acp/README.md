# Cursor LLM Provider 插件

OpenClaw 插件，通过本地 HTTP 代理提供 OpenAI 兼容 API，将请求经 cursor-agent 转发至 Cursor，复用 Cursor 订阅作为 LLM 提供商。

## 前置条件

- Node.js 18+
- cursor-agent CLI 已安装且在 PATH 中
- 已执行 `cursor-agent login` 完成 Cursor 认证
- OpenClaw 已安装

## 安装

```bash
cd extensions/cursor-acp
npm install
```

## 使用

1. 在 OpenClaw 中启用 `cursor-acp` 插件。插件会自动启动本地 HTTP 代理（默认端口 32124），通过 `cursor-agent models` 发现可用模型，并注册为 LLM 提供商。
2. 在 OpenClaw 中选择以 `cursor-acp/` 为前缀的模型（如 `cursor-acp/auto`、`cursor-acp/claude-sonnet-4-20250514`）。
3. 像使用其他 LLM 提供商一样使用 OpenClaw，请求将通过本地代理转发至 Cursor。

## 配置

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| port | 32124 | 代理监听端口 |
| host | 127.0.0.1 | 代理绑定地址 |

## 故障排查

| 问题 | 解决方案 |
|------|----------|
| "cursor-agent 未找到" | 确认 cursor-agent 已安装并在 PATH 中 |
| "Cursor 未认证" | 执行 `cursor-agent login` |
| 端口被占用 | 代理自动选择 32124–32279 范围内的下一个可用端口 |
| 模型列表为空 | 检查 cursor-agent 是否正常：`cursor-agent models` |
