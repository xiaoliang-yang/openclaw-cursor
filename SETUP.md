# OpenClaw Cursor Provider 完整设置指南

## 问题：onboard 看不到 Cursor 选项

### 原因
插件没有被正确编译或加载。

### 解决步骤

#### 1. 确认插件已正确安装

```bash
ls -la ~/.openclaw/extensions/openclaw-cursor/
```

应该看到：
- dist/ 目录（包含编译后的 JS 文件）
- openclaw.plugin.json
- package.json
- node_modules/

如果缺少 dist/ 目录，说明没有编译成功。

#### 2. 手动编译插件

```bash
cd ~/.openclaw/extensions/openclaw-cursor

# 安装依赖（如果还没安装）
npm install

# 编译 TypeScript
npm run build

# 验证 dist 目录是否存在
ls -la dist/
# 应该看到 index.js, index.d.ts 等文件
```

#### 3. 确认插件被加载

```bash
# 列出所有已安装插件
openclaw plugin list

# 应该看到 openclaw-cursor 并且状态为 active
```

如果看不到插件，检查：
```bash
# 查看插件配置
cat ~/.openclaw/extensions/openclaw-cursor/openclaw.plugin.json
```

内容应该类似：
```json
{
  "id": "openclaw-cursor",
  "name": "OpenClaw Cursor Provider",
  "version": "0.1.0",
  "type": "provider",
  "entry": "dist/index.js",
  "provider": {
    "id": "cursor",
    "label": "Cursor (复用订阅)",
    ...
  }
}
```

#### 4. 重启 OpenClaw

```bash
# 停止所有 openclaw 进程
pkill -f openclaw

# 清除可能的缓存（可选）
rm -rf ~/.openclaw/cache

# 重新启动
openclaw gateway
```

#### 5. 运行 onboard

```bash
openclaw onboard
```

现在应该能看到 "Cursor (复用订阅)" 选项。

#### 6. 如果还是看不到

检查 OpenClaw 日志：
```bash
openclaw gateway --verbose 2>&1 | grep -i cursor
```

查看是否有错误信息。

### 完整重装脚本

如果以上都不行，可以完整重装：

```bash
# 1. 停止 OpenClaw
pkill -f openclaw

# 2. 删除旧插件
rm -rf ~/.openclaw/extensions/openclaw-cursor
rm -rf ~/.openclaw/extensions/cursor-acp  # 如果有旧版本

# 3. 清理配置（备份先）
cp ~/.openclaw/openclaw.json ~/.openclaw/openclaw.json.backup.$(date +%Y%m%d%H%M%S)

# 编辑配置，删除 cursor 和 cursor-acp 相关配置
# 注意：这会删除所有 cursor 配置，需要重新配置
openclaw config edit

# 4. 重新安装
cd /Users/xiaoliang.yang/workspace/openclaw-cursor
sh install.sh

# 5. 验证编译
ls -la ~/.openclaw/extensions/openclaw-cursor/dist/

# 6. 重启并配置
openclaw gateway &
openclaw onboard
```

### 常见问题

#### Q: npm run build 报错

A: 检查 TypeScript 版本：
```bash
cd ~/.openclaw/extensions/openclaw-cursor
./node_modules/.bin/tsc --version
# 应该是 5.x 版本

# 如果报错，尝试：
rm -rf node_modules
npm install
npm run build
```

#### Q: 插件已安装但 onboard 看不到

A: 检查 OpenClaw 版本是否支持 Provider 插件：
```bash
openclaw --version
# 需要支持 Provider 插件的版本

# 查看插件系统日志
openclaw plugin list --verbose
```

#### Q: dist 目录存在但插件未加载

A: 检查 entry 路径是否正确：
```bash
cat ~/.openclaw/extensions/openclaw-cursor/openclaw.plugin.json | grep entry
# 应该指向 "dist/index.js"

# 检查文件是否存在
ls -la ~/.openclaw/extensions/openclaw-cursor/dist/index.js
```
