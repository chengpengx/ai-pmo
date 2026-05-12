const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/reports/weekly - 周报
router.get('/weekly', (req, res) => {
  try {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];

    // 本周活跃项目
    const activeProjects = db.prepare(`
      SELECT * FROM projects WHERE status = 'active' ORDER BY updatedAt DESC
    `).all();

    // 本周新建的任务
    const newTasks = db.prepare(`
      SELECT t.*, p.name AS projectName FROM tasks t
      JOIN projects p ON t.projectId = p.id
      WHERE date(t.dueDate) >= date('now','localtime')
      ORDER BY t.dueDate ASC
    `).all();

    // 本周完成的任务（tasks 表无 updatedAt，用 startDate 近似）
    const doneTasks = db.prepare(`
      SELECT COUNT(*) AS count FROM tasks
      WHERE status = 'done'
    `).get().count;

    // 风险变化（新增 vs 已解决）
    const newRisks = db.prepare(`
      SELECT COUNT(*) AS count FROM risks
      WHERE createdAt >= datetime('now','localtime','-7 days')
    `).get().count;

    const resolvedRisks = db.prepare(`
      SELECT COUNT(*) AS count FROM risks
      WHERE status IN ('resolved','closed')
        AND updatedAt >= datetime('now','localtime','-7 days')
    `).get().count;

    // 资源使用汇总
    const resourceSummary = db.prepare(`
      SELECT type, SUM(allocated) AS totalAllocated, SUM(used) AS totalUsed
      FROM resources
      GROUP BY type
    `).all();

    // 各项目进度变化
    const projectProgress = db.prepare(`
      SELECT id, name, progress, healthScore, status
      FROM projects
      WHERE status != 'draft'
      ORDER BY updatedAt DESC
    `).all();

    // 匹配前端 WeeklyReport 格式
    const riskChanges = [];
    if (newRisks > 0) riskChanges.push({ projectName: '全局', change: `本周新增 ${newRisks} 个风险` });
    if (resolvedRisks > 0) riskChanges.push({ projectName: '全局', change: `本周解决 ${resolvedRisks} 个风险` });

    const resourceUsage = resourceSummary.map(r => ({
      type: r.type,
      usage: r.totalUsed || 0,
      total: r.totalAllocated || 0,
    }));

    const projectUpdates = projectProgress.map(p => {
      const tasks = db.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN status=\'done\' THEN 1 ELSE 0 END) AS done FROM tasks WHERE projectId = ?').get(p.id);
      return {
        projectName: p.name,
        progress: p.progress,
        highlights: `健康度 ${p.healthScore}分，任务完成 ${tasks?.done || 0}/${tasks?.total || 0}`,
      };
    });

    const today = new Date();
    const weekStart = new Date(today); weekStart.setDate(today.getDate() - 7);

    res.json({
      code: 0,
      data: {
        weekStart: weekStart.toISOString().split('T')[0],
        weekEnd: today.toISOString().split('T')[0],
        summary: `共 ${activeProjects.length} 个活跃项目，本周完成 ${doneTasks} 个任务，新增 ${newRisks} 个风险`,
        riskChanges,
        resourceUsage,
        projectUpdates,
      },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/reports/project/:id - 单项目报表
router.get('/project/:id', (req, res) => {
  try {
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.json({ code: 1, message: '项目不存在' });

    const tasks = db.prepare('SELECT * FROM tasks WHERE projectId = ?').all(req.params.id);
    const totalTasks = tasks.length;
    const doneTasks = tasks.filter(t => t.status === 'done').length;
    const taskCompletionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const risks = db.prepare('SELECT * FROM risks WHERE projectId = ?').all(req.params.id);
    const unresolvedRisks = risks.filter(r => !['resolved', 'closed'].includes(r.status)).length;
    const escalatedRisks = risks.filter(r => r.status === 'escalated').length;

    const resources = db.prepare('SELECT * FROM resources WHERE projectId = ?').all(req.params.id);
    const resourceUtilization = resources.map(r => ({
      name: r.name,
      type: r.type,
      allocated: r.allocated,
      used: r.used,
      utilizationRate: r.allocated > 0 ? Math.round((r.used / r.allocated) * 100) : 0,
      status: r.status,
    }));

    const metrics = db.prepare('SELECT * FROM metrics WHERE projectId = ? ORDER BY recordDate ASC').all(req.params.id);
    // 按 name 分组形成趋势
    const metricsTrend = {};
    for (const m of metrics) {
      if (!metricsTrend[m.name]) metricsTrend[m.name] = [];
      metricsTrend[m.name].push({ value: m.value, target: m.target, recordDate: m.recordDate, trend: m.trend });
    }

    // 最近活动
    const recentActivities = db.prepare(`
      SELECT * FROM activities WHERE projectId = ? ORDER BY createdAt DESC LIMIT 10
    `).all(req.params.id);

    res.json({
      code: 0,
      data: {
        project,
        taskCompletionRate,
        totalTasks,
        doneTasks,
        risks: { total: risks.length, unresolved: unresolvedRisks, escalated: escalatedRisks },
        resourceUtilization,
        metricsTrend,
        recentActivities,
      },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
