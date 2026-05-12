const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/trends/:projectId
router.get('/:projectId', (req, res) => {
  try {
    const pid = req.params.projectId;

    // 该项目所有指标的时间序列
    const metrics = db.prepare(`
      SELECT name, category, value, target, unit, recordDate
      FROM metrics
      WHERE projectId = ?
      ORDER BY name, recordDate
    `).all(pid);

    // 按指标名分组
    const grouped = {};
    metrics.forEach(m => {
      if (!grouped[m.name]) {
        grouped[m.name] = {
          name: m.name,
          category: m.category,
          unit: m.unit,
          target: m.target,
          data: []
        };
      }
      grouped[m.name].data.push({
        date: m.recordDate,
        value: m.value
      });
    });

    const series = Object.values(grouped);

    // 按类别分组的统计摘要
    const categorySummary = {};
    series.forEach(s => {
      if (!categorySummary[s.category]) {
        categorySummary[s.category] = { metrics: [], avgTargetMet: 0 };
      }
      const latest = s.data[s.data.length - 1]?.value || 0;
      const target = s.target || 0;
      const met = target > 0 ? Math.min(latest / target, 1) * 100 : 0;
      categorySummary[s.category].metrics.push({
        name: s.name,
        latest: latest,
        target: target,
        metPercent: Math.round(met)
      });
    });
    Object.values(categorySummary).forEach(cs => {
      cs.avgTargetMet = Math.round(cs.metrics.reduce((s, m) => s + m.metPercent, 0) / cs.metrics.length);
    });

    // 项目健康趋势（基于activities按月聚合）
    const monthlyActivities = db.prepare(`
      SELECT strftime('%Y-%m', createdAt) AS month,
             COUNT(*) AS count,
             SUM(CASE WHEN type = 'task_completed' THEN 1 ELSE 0 END) AS tasksCompleted,
             SUM(CASE WHEN type = 'risk_identified' THEN 1 ELSE 0 END) AS risksIdentified,
             SUM(CASE WHEN type = 'status_changed' THEN 1 ELSE 0 END) AS statusChanges
      FROM activities
      WHERE projectId = ?
      GROUP BY month
      ORDER BY month
    `).all(pid);

    res.json({
      code: 0,
      data: {
        projectId: parseInt(pid),
        metricsSeries: series,
        categorySummary,
        monthlyActivities,
        totalMetrics: series.length
      }
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
