#!/bin/bash

# AI-PMO 启动脚本

echo "🚀 启动 AI-PMO 平台..."

# 启动后端
echo "📡 启动后端服务..."
cd "$(dirname "$0")/backend"
if [ ! -f "ai-pmo.db" ]; then
    echo "   🗄️  初始化数据库..."
    node seed.js
fi
node server.js &
BACKEND_PID=$!
echo "   ✅ 后端运行在 http://localhost:3001 (PID: $BACKEND_PID)"

# 启动前端
echo "🎨 启动前端服务..."
cd "$(dirname "$0")/frontend"
npm run dev &
FRONTEND_PID=$!
echo "   ✅ 前端运行在 http://localhost:5173 (PID: $FRONTEND_PID)"

echo ""
echo "🎉 AI-PMO 平台已启动！"
echo "   前端: http://localhost:5173"
echo "   后端: http://localhost:3001"
echo ""
echo "按 Ctrl+C 停止服务"

# 等待中断
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
