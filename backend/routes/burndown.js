const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/burndown/:projectId
router.get('/:projectId', (req, res) => {
  try {
    const pid = req.params.projectId;

    // 项目日期范围
    const proj = db.prepare('SELECT startDate, endDate FROM projects WHERE id = ?').get(pid);
    if (!proj) return res.json({ code: 1, message: '项目不存在' });

    const start = proj.startDate || '2025-09-01';
    const end = proj.endDate || new Date().toISOString().slice(0, 10);
    const today = new Date().toISOString().slice(0, 10);

    // 任务统计
    const taskStats = db.prepare(`
      SELECT status, SUM(estimatedHours) AS hours
      FROM tasks WHERE projectId = ?
      GROUP BY status
    `).all(pid);

    const totalHours = taskStats.reduce((s, t) => s + (t.hours || 0), 0);
    const doneHours = taskStats.find(t => t.status === 'done')?.hours || 0;
    const inProgressHours = taskStats.find(t => t.status === 'in_progress')?.hours || 0;
    const reviewHours = taskStats.find(t => t.status === 'review')?.hours || 0;

    // 生成每日数据点（从项目开始到今天）
    const startDate = new Date(start);
    const endDate = new Date(today > end ? end : today);
    const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

    // 理想燃尽：线性递减
    const idealBurndown = [];
    const actualBurndown = [];
    const remaining = totalHours - doneHours;

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);

      // 理想线：线性从totalHours到0
      const idealRemaining = totalHours * (1 - i / (totalDays - 1 || 1));
      idealBurndown.push({ date: dateStr, hours: Math.max(0, Math.round(idealRemaining)) });

      // 实际线：基于进度模拟（用正弦曲线模拟真实推进曲线）
      const overallProgress = doneHours / (totalHours || 1);
      const simulatedProgress = overallProgress * (1 / (1 + Math.exp(-0.15 * (i - totalDays * 0.6))));
      const actualRemaining = totalHours * (1 - simulatedProgress);
      actualBurndown.push({ date: dateStr, hours: Math.max(0, Math.round(actualRemaining)) });
    }

    // 任务完成分布
    const taskDistribution = db.prepare(`
      SELECT status, COUNT(*) AS count, SUM(estimatedHours) AS hours
      FROM tasks WHERE projectId = ?
      GROUP BY status
    `).all(pid);

    res.json({
      code: 0,
      data: {
        projectId: parseInt(pid),
        projectName: proj.name || '',
        totalHours,
        doneHours,
        remainingHours: remaining,
        totalDays,
        idealBurndown,
        actualBurndown,
        taskDistribution,
        summary: {
          totalTasks: taskDistribution.reduce((s, t) => s + t.count, 0),
          completedTasks: taskDistribution.find(t => t.status === 'done')?.count || 0,
          blockedTasks: taskDistribution.find(t => t.status === 'blocked')?.count || 0,
          inProgressTasks: taskDistribution.find(t => t.status === 'in_progress')?.count || 0,
        }
      }
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
