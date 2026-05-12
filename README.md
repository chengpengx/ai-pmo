# AI-PMO 智能项目管理平台

企业级 AI 项目管理办公室系统，专为 AI 项目的不确定性、复杂性和快速迭代特点设计。

## ✨ 核心特性

- **多项目看板** - 统一管理所有 AI 项目
- **智能健康度评分** - 进度40% + 风险30% + 预算30%
- **风险矩阵** - 可视化风险识别与跟踪
- **资源监控** - GPU/人力/预算实时追踪
- **智能预警** - 自动识别延期、超支、资源瓶颈
- **AI 专项指标** - 准确率、延迟、成本等专业指标

## 🚀 快速启动

### 后端
```bash
cd backend
npm install
node seed.js    # 初始化数据库（仅需一次）
node server.js  # 启动服务
```
服务运行在 http://localhost:3001

### 前端
```bash
cd frontend
npm install
npm run dev     # 启动开发服务器
```
服务运行在 http://localhost:5173

## 📁 项目结构

```
ai-pmo/
├── backend/              # Node.js + Express + SQLite
│   ├── server.js         # 入口文件
│   ├── routes/           # API 路由
│   ├── services/         # 业务逻辑
│   ├── models/           # 数据模型
│   └── seed.js           # 数据初始化
├── frontend/             # React + TypeScript + Vite
│   ├── src/
│   │   ├── pages/        # 页面组件
│   │   ├── components/   # 通用组件
│   │   ├── api/          # API 客户端
│   │   └── types/        # TypeScript 类型
│   └── package.json
└── README.md
```

## 🛠 技术栈

**后端**
- Node.js + Express
- better-sqlite3 (同步 SQLite)
- CORS 跨域支持

**前端**
- React 18
- TypeScript
- Vite (构建工具)
- Ant Design (UI 组件)
- ECharts (图表)
- React Router (路由)

## 📊 数据模型

- **projects** - 项目信息
- **phases** - 项目阶段（研究、数据准备、模型开发、训练、评估、部署）
- **tasks** - 任务明细
- **risks** - 风险登记册
- **resources** - 资源分配（GPU/CPU/人力/预算）
- **metrics** - 关键指标
- **activities** - 操作日志

## 🔌 API 接口

| 接口 | 说明 |
|------|------|
| GET /api/projects | 项目列表 |
| GET /api/projects/:id | 项目详情 |
| POST /api/projects | 创建项目 |
| GET /api/projects/:id/tasks | 任务列表 |
| GET /api/projects/:id/risks | 风险列表 |
| GET /api/dashboard | 仪表盘数据 |
| GET /api/reports | 报表数据 |

## 📱 功能截图

（待补充）

## 📝 开发计划

- [x] 后端基础架构
- [x] 数据库设计
- [x] API 接口
- [x] 前端框架
- [x] 基础页面
- [ ] 数据可视化增强
- [ ] 报表导出功能
- [ ] 用户权限管理
- [ ] 邮件通知

## 📄 License

MIT
