const express = require('express');
const cors = require('cors');
const config = require('./config');
const db = require('./db');
const errorHandler = require('./middleware/errorHandler');
const authMiddleware = require('./middleware/auth');
const { requireWrite, requireAdmin } = require('./middleware/auth');

const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// 认证路由（无需 authMiddleware）
app.use('/api/auth', require('./routes/auth'));
// 模板路由（无需认证）
app.use('/api/templates', authMiddleware, require('./routes/templates'));

// 全局跨项目路由
app.use('/api/requirements', authMiddleware, require('./routes/requirements_all'));
app.use('/api/badcases', authMiddleware, require('./routes/badcases_all'));

// 子资源路由（带权限控制）
app.use('/api/projects/:projectId/phases', authMiddleware, require('./routes/phases'));
app.use('/api/projects/:projectId/tasks', authMiddleware, require('./routes/tasks'));
app.use('/api/projects/:projectId/risks', authMiddleware, require('./routes/risks'));
app.use('/api/projects/:projectId/resources', authMiddleware, require('./routes/resources'));
app.use('/api/projects/:projectId/metrics', authMiddleware, require('./routes/metrics'));
app.use('/api/projects/:projectId/requirements', authMiddleware, require('./routes/requirements'));
app.use('/api/projects/:projectId/defects', authMiddleware, require('./routes/defects'));
app.use('/api/projects/:projectId/badcases', authMiddleware, require('./routes/badcases'));
app.use('/api/projects/:projectId/datasets', authMiddleware, require('./routes/datasets'));
app.use('/api/projects/:projectId/milestones', authMiddleware, require('./routes/milestones'));
app.use('/api/projects/:projectId/members', authMiddleware, require('./routes/members'));

// 项目主路由
app.use('/api/projects', authMiddleware, require('./routes/projects'));
app.use('/api/dashboard', authMiddleware, require('./routes/dashboard'));
app.use('/api/activities', authMiddleware, require('./routes/activities'));
app.use('/api/export', authMiddleware, require('./routes/export'));
// app.use('/api/export', authMiddleware, require('./routes/excel-export')); // TODO: create excel-export route
app.use('/api/reports', authMiddleware, require('./routes/reports'));
app.use('/api/burndown', authMiddleware, require('./routes/burndown'));
app.use('/api/trends', authMiddleware, require('./routes/trends'));
app.use('/api/roadmap', authMiddleware, require('./routes/roadmap'));

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`AI-PMO Backend running on port ${config.port}`);
});
