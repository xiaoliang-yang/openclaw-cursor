#!/bin/bash

# OpenClaw Cursor Provider 插件一键安装脚本
# 用于 OpenClaw 的 Cursor LLM Provider 插件

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 路径定义
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXTENSION_SOURCE="$SCRIPT_DIR/extensions/openclaw-cursor"
OPENCLAW_DIR="$HOME/.openclaw"
EXTENSION_TARGET="$OPENCLAW_DIR/extensions/openclaw-cursor"

echo -e "${BLUE}🦞 OpenClaw Cursor Provider 插件安装程序${NC}"
echo "========================================"

# 检查前置条件
check_prerequisites() {
    echo -e "\n${BLUE}📋 检查前置条件...${NC}"
    
    # 检查 Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js 未安装，请先安装 Node.js 18+${NC}"
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        echo -e "${RED}❌ Node.js 版本过低 ($NODE_VERSION)，需要 18+${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ Node.js $(node --version)${NC}"
    
    # 检查 cursor-agent
    if ! command -v cursor-agent &> /dev/null; then
        echo -e "${YELLOW}⚠️  cursor-agent 未在 PATH 中找到${NC}"
        echo "   请确保已安装 cursor-agent: npm install -g cursor-agent"
        echo "   安装后运行: cursor-agent login"
    else
        echo -e "${GREEN}✅ cursor-agent 已安装${NC}"
        
        # 检查是否已登录
        if cursor-agent models &> /dev/null; then
            echo -e "${GREEN}✅ cursor-agent 已认证${NC}"
        else
            echo -e "${YELLOW}⚠️  cursor-agent 未认证${NC}"
            echo "   请运行: cursor-agent login"
        fi
    fi
    
    # 检查 OpenClaw
    if ! command -v openclaw &> /dev/null; then
        echo -e "${RED}❌ OpenClaw 未安装${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ OpenClaw 已安装${NC}"
    
    # 检查插件源文件
    if [ ! -d "$EXTENSION_SOURCE" ]; then
        echo -e "${RED}❌ 插件源文件不存在: $EXTENSION_SOURCE${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ 插件源文件存在${NC}"
}

# 安装插件
install_extension() {
    echo -e "\n${BLUE}📦 安装插件...${NC}"
    
    # 创建目标目录
    mkdir -p "$OPENCLAW_DIR/extensions"
    
    # 如果目录已存在，先删除
    if [ -d "$EXTENSION_TARGET" ]; then
        echo -e "${YELLOW}⚠️  目录已存在，正在更新...${NC}"
        rm -rf "$EXTENSION_TARGET"
    fi
    
    # 复制时排除 node_modules 和 dist，避免符号链接/路径错误；目标处再 npm install
    if command -v rsync &> /dev/null; then
        rsync -a --exclude=node_modules --exclude=dist "$EXTENSION_SOURCE/" "$EXTENSION_TARGET/"
    else
        mkdir -p "$EXTENSION_TARGET"
        (cd "$EXTENSION_SOURCE" && find . -maxdepth 1 ! -name . ! -name node_modules ! -name dist -exec cp -R {} "$EXTENSION_TARGET/" \;)
    fi
    echo -e "${GREEN}✅ 插件已复制到 $EXTENSION_TARGET${NC}"
    
    cd "$EXTENSION_TARGET"
    echo -e "${BLUE}📥 安装依赖...${NC}"
    npm install
    
    # 编译
    echo -e "${BLUE}🔨 编译插件...${NC}"
    npm run build
    
    echo -e "${GREEN}✅ 插件安装完成${NC}"
}

# 更新 OpenClaw 配置，添加插件到 allowlist
update_config() {
    echo -e "\n${BLUE}⚙️  更新 OpenClaw 配置...${NC}"
    
    CONFIG_FILE="$OPENCLAW_DIR/openclaw.json"
    
    if [ ! -f "$CONFIG_FILE" ]; then
        echo -e "${RED}❌ 配置文件不存在: $CONFIG_FILE${NC}"
        exit 1
    fi
    
    # 使用 Node.js 更新配置，添加 plugins.allow
    node << EOF
const fs = require('fs');
const configFile = '$CONFIG_FILE';
const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));

// 添加插件到 plugins.allow
if (!config.plugins) {
    config.plugins = {};
}
if (!config.plugins.allow) {
    config.plugins.allow = [];
}

// 添加 openclaw-cursor 到 allowlist
const pluginId = 'openclaw-cursor';
if (!config.plugins.allow.includes(pluginId)) {
    config.plugins.allow.push(pluginId);
    console.log('✅ Added openclaw-cursor to plugins.allow');
} else {
    console.log('ℹ️  openclaw-cursor already in plugins.allow');
}

fs.writeFileSync(configFile, JSON.stringify(config, null, 2));
console.log('✅ Configuration updated');
EOF
    
    echo -e "${GREEN}✅ OpenClaw 配置更新完成${NC}"
}

# 显示完成信息
show_completion() {
    echo -e "\n${GREEN}🎉 安装完成！${NC}"
    echo "========================================"
    echo -e "\n${BLUE}📖 使用说明：${NC}"
    echo ""
    echo "1. 重启 OpenClaw:"
    echo "   pkill -f openclaw"
    echo "   openclaw gateway"
    echo ""
    echo "2. 配置 Provider:"
    echo "   openclaw onboard"
    echo "   选择 'Cursor (复用订阅)' -> '本地代理'"
    echo ""
    echo "3. 使用模型:"
    echo "   openclaw agent --model cursor/cursor-auto '你好'"
    echo ""
    echo "4. 查看可用模型:"
    echo "   openclaw models list"
    echo ""
    echo -e "${YELLOW}💡 提示：${NC}"
    echo "   - 确保 cursor-agent 已登录: cursor-agent login"
    echo "   - 代理默认端口: 32124"
    echo "   - 环境变量: CURSOR_ACP_HOST, CURSOR_ACP_PORT"
    echo ""
    echo -e "${BLUE}🆘 故障排查：${NC}"
    echo "   - 如果模型列表为空，检查: cursor-agent models"
    echo "   - 如果代理无法启动，检查端口占用: lsof -i :32124"
    echo "   - 查看日志: openclaw gateway --verbose"
}

# 主流程
main() {
    check_prerequisites
    install_extension
    update_config
    show_completion
}

# 运行
main
