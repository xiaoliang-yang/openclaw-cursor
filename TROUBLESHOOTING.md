# OpenClaw Cursor Provider 故障排查

## 问题：只能看到 2 个旧模型（cursor-acp/xxx）

### 原因
你看到的是旧版本 `cursor-acp` 的配置，而不是新的 `openclaw-cursor` 插件。

### 解决步骤

#### 1. 确认插件安装位置

```bash
ls -la ~/.openclaw/extensions/
```

应该看到：
- `openclaw-cursor/` (新插件) ✅
- 不应该有 `cursor-acp/` (旧插件) ❌

#### 2. 如果存在旧插件，删除它

```bash
rm -rf ~/.openclaw/extensions/cursor-acp
```

#### 3. 重新安装新插件

```bash
cd /Users/xiaoliang.yang/workspace/openclaw-cursor
sh install.sh
```

#### 4. 配置 Provider

```bash
openclaw onboard
```

选择：
- "Cursor (复用订阅)" 
- "本地代理"

#### 5. 验证配置

查看 OpenClaw 配置：
```bash
cat ~/.openclaw/openclaw.json | grep -A 20 '"cursor"'
```

应该看到类似：
```json
"cursor": {
  "baseUrl": "http://127.0.0.1:32124/v1",
  "api": "openai-completions",
  "models": [
    {
      "id": "cursor-auto",
      "name": "Auto"
    },
    {
      "id": "cursor-gpt-5.3-codex",
      "name": "GPT-5.3 Codex"
    },
    ...
  ]
}
```

#### 6. 重启 OpenClaw

```bash
# 如果有运行的 openclaw 进程，先停止
pkill -f openclaw

# 重新启动
openclaw gateway
```

#### 7. 验证模型列表

在 OpenClaw TUI 中：
```
/models
```

应该看到：
- cursor/cursor-auto
- cursor/cursor-composer-1.5
- cursor/cursor-gpt-5.3-codex
- cursor/cursor-opus-4.6-thinking
- ... (40+ 个模型)

### 如果还是不行

#### 检查插件是否正确加载

```bash
openclaw plugin list
```

应该看到 `openclaw-cursor` 状态为 `active`。

#### 手动检查配置文件

```bash
# 备份配置
cp ~/.openclaw/openclaw.json ~/.openclaw/openclaw.json.backup

# 编辑配置，删除旧的 cursor-acp 配置
# 保留 cursor 配置（如果有）
nano ~/.openclaw/openclaw.json
```

#### 重新配置

```bash
# 删除所有 cursor 相关配置
openclaw config edit
# 手动删除 models.providers.cursor-acp
# 手动删除 models.providers.cursor (如果有)

# 重新运行 onboarding
openclaw onboard
```

## 常见问题

### Q: 为什么 auth.run() 返回了 40 个模型，但 /models 只显示 2 个？

A: 可能的原因：
1. OpenClaw 配置中混合了新旧插件
2. 旧配置覆盖了新配置
3. 插件没有被正确激活

解决方案：清理旧配置，重新安装。

### Q: 如何确认新插件正在运行？

A: 检查日志：
```bash
openclaw gateway --verbose
```

应该看到 `[openclaw-cursor]` 开头的日志。

### Q: 模型 ID 格式问题

旧格式：`cursor-acp/auto`, `cursor-acp/claude-sonnet-4-20250514`  
新格式：`cursor/cursor-auto`, `cursor/cursor-opus-4.6-thinking`

如果看到旧格式，说明还在使用旧插件。
