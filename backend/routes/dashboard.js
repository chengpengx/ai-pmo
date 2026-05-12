const express = require('express');
const router = express.Router();
const db = require('../db');
const { getAlerts } = require('../services/alertService');

// GET /api/dashboard/stats - 全局统计（重构版）
router.get('/stats', (req, res) => {
  try {
    // ---------- 项目总数 & 状态 ----------
    const totalProjects = db.prepare('SELECT COUNT(*) AS count FROM projects').get().count;

    const statusDist = db.prepare(`
      SELECT status, COUNT(*) AS count FROM projects GROUP BY status
    `).all();
    const statusMap = {};
    for (const s of statusDist) statusMap[s.status] = s.count;

    const activeProjects = statusMap['active'] || 0;
    const completedProjects = statusMap['completed'] || 0;

    // ---------- 平均健康度 ----------
    const avgHealth = db.prepare(`
      SELECT COALESCE(AVG(healthScore), 0) AS avg FROM projects
    `).get();
    const averageHealthScore = Math.round(avgHealth.avg * 10) / 10;

    // ---------- 健康度分布 ----------
    const healthRows = db.prepare(`
      SELECT
        CASE
          WHEN healthScore >= 80 THEN 'healthy'
          WHEN healthScore >= 60 THEN 'warning'
          ELSE 'danger'
        END AS level,
        COUNT(*) AS count
      FROM projects
      GROUP BY level
    `).all();
    const healthDistribution = { healthy: 0, warning: 0, danger: 0 };
    for (const h of healthRows) {
      if (h.level === 'healthy') healthDistribution.healthy = h.count;
      else if (h.level === 'warning') healthDistribution.warning = h.count;
      else healthDistribution.danger = h.count;
    }

    // ---------- 预算总览 ----------
    const budgetStat = db.prepare(`
      SELECT COALESCE(SUM(budget), 0) AS totalBudget, COALESCE(SUM(spent), 0) AS totalSpent
      FROM projects
    `).get();
    const totalBudget = budgetStat.totalBudget;
    const totalSpent = budgetStat.totalSpent;
    const budgetUsageRate = totalBudget > 0 ? Math.round(totalSpent / totalBudget * 1000) / 10 : 0;

    // ---------- 人力平均负荷率 ----------
    const workloadStat = db.prepare(`
      SELECT AVG(util) AS avgUtil FROM (
        SELECT
          CASE WHEN allocated > 0 THEN used / allocated * 100 ELSE 0 END AS util
        FROM resources WHERE type = 'human'
      )
    `).get();
    const averageWorkload = Math.round((workloadStat.avgUtil || 0) * 10) / 10;

    // ---------- 风险统计 ----------
    const riskRows = db.prepare(`
      SELECT probability, impact, status FROM risks
    `).all();
    const riskStats = { high: 0, medium: 0, low: 0, open: 0 };
    for (const r of riskRows) {
      if (r.status !== 'closed' && r.status !== 'resolved') {
        riskStats.open++;
        if (r.impact === 'high' || r.probability === 'high') riskStats.high++;
        else if (r.impact === 'medium' || r.probability === 'medium') riskStats.medium++;
        else riskStats.low++;
      }
    }

    // ---------- 风险矩阵数据（概率 vs 影响） ----------
    const riskMatrixRows = db.prepare(`
      SELECT probability, impact, COUNT(*) AS count
      FROM risks WHERE status NOT IN ('closed', 'resolved')
      GROUP BY probability, impact
    `).all();
    const riskMatrix = { high: { high: 0, medium: 0, low: 0 }, medium: { high: 0, medium: 0, low: 0 }, low: { high: 0, medium: 0, low: 0 } };
    for (const r of riskMatrixRows) {
      riskMatrix[r.probability][r.impact] = r.count;
    }

    // ---------- 高风险项目 Top 5 ----------
    const topRiskProjects = db.prepare(`
      SELECT p.id, p.name, COUNT(r.id) AS riskCount
      FROM risks r
      JOIN projects p ON r.projectId = p.id
      WHERE r.status NOT IN ('closed', 'resolved')
        AND (r.impact = 'high' OR r.probability = 'high')
      GROUP BY r.projectId
      ORDER BY riskCount DESC, r.createdAt DESC
      LIMIT 5
    `).all();

    // ---------- 项目进度列表 ----------
    const projectProgressList = db.prepare(`
      SELECT id, name, status, progress, healthScore, budget, spent, endDate
      FROM projects
      ORDER BY healthScore ASC, endDate ASC
    `).all();

    // ---------- 健康度分布（各项目明细，用于雷达图） ----------
    const projectHealthList = db.prepare(`
      SELECT name, healthScore FROM projects WHERE healthScore IS NOT NULL
    `).all();

    res.json({
      code: 0,
      data: {
        totalProjects,
        activeProjects,
        completedProjects,
        averageHealthScore,
        healthDistribution,
        totalBudget,
        totalSpent,
        budgetUsageRate,
        averageWorkload,
        riskStats,
        riskMatrix,
        topRiskProjects,
        projectProgressList,
        projectHealthList,
      },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/dashboard/workload-matrix - 人力负荷热力图数据
router.get('/workload-matrix', (req, res) => {
  try {
    // 查询所有 type='human' 的资源，按项目和人员聚合
    const rows = db.prepare(`
      SELECT p.name AS projectName, r.assignee, r.allocated, r.used
      FROM resources r
      JOIN projects p ON r.projectId = p.id
      WHERE r.type = 'human' AND r.assignee IS NOT NULL AND r.assignee != ''
    `).all();

    // 收集去重的项目名和人员名
    const projectSet = new Set();
    const memberSet = new Set();
    for (const row of rows) {
      projectSet.add(row.projectName);
      memberSet.add(row.assignee);
    }
    const projects = Array.from(projectSet);
    const members = Array.from(memberSet);

    // 构建 matrix: matrix[projectIdx][memberIdx] = { allocated, used }
    const projIdx = Object.fromEntries(projects.map((p, i) => [p, i]));
    const memIdx = Object.fromEntries(members.map((m, i) => [m, i]));

    const matrix = [];
    const utilizationMatrix = []; // 利用率百分比
    for (let i = 0; i < projects.length; i++) {
      matrix[i] = new Array(members.length).fill(0);
      utilizationMatrix[i] = new Array(members.length).fill(0);
    }

    for (const row of rows) {
      const pi = projIdx[row.projectName];
      const mi = memIdx[row.assignee];
      if (pi !== undefined && mi !== undefined) {
        matrix[pi][mi] = row.allocated;
        utilizationMatrix[pi][mi] = row.allocated > 0
          ? Math.round(row.used / row.allocated * 100)
          : 0;
      }
    }

    res.json({
      code: 0,
      data: { projects, members, matrix, utilizationMatrix },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/dashboard/alerts - 告警列表
router.get('/alerts', (req, res) => {
  try {
    const alerts = getAlerts();
    res.json({ code: 0, data: alerts, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/dashboard/timeline - 最近活动
router.get('/timeline', (req, res) => {
  try {
    const activities = db.prepare(`
      SELECT a.id, a.projectId, a.type, a.description, a.user, a.createdAt, p.name AS projectName
      FROM activities a
      LEFT JOIN projects p ON a.projectId = p.id
      ORDER BY a.createdAt DESC
      LIMIT 20
    `).all();
    const timeline = activities.map(a => ({
      id: a.id,
      projectId: a.projectId,
      projectName: a.projectName || '',
      action: a.type,
      detail: a.description,
      timestamp: a.createdAt,
    }));
    res.json({ code: 0, data: timeline, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/dashboard/gantt - 甘特图数据（保留，其他页面可能用到）
router.get('/gantt', (req, res) => {
  try {
    const projects = db.prepare(`
      SELECT id, name, status, progress, healthScore, startDate, endDate
      FROM projects WHERE startDate IS NOT NULL
      ORDER BY startDate ASC
    `).all();

    const phases = db.prepare(`
      SELECT id, projectId, name, \`order\`, status, startDate, endDate
      FROM phases WHERE startDate IS NOT NULL AND endDate IS NOT NULL
      ORDER BY projectId, \`order\`
    `).all();

    const phasesMap = {};
    for (const ph of phases) {
      if (!phasesMap[ph.projectId]) phasesMap[ph.projectId] = [];
      phasesMap[ph.projectId].push(ph);
    }

    const data = projects.map(p => ({
      id: p.id,
      name: p.name,
      status: p.status,
      progress: p.progress,
      healthScore: p.healthScore,
      startDate: p.startDate,
      endDate: p.endDate,
      phases: phasesMap[p.id] || [],
    }));

    res.json({ code: 0, data, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/dashboard/comparison - 项目对比分析（保留，其他页面可能用到）
router.get('/comparison', (req, res) => {
  try {
    const projects = db.prepare(`
      SELECT id, name, status, progress, healthScore, budget, spent, aiType
      FROM projects
    `).all();

    const data = projects.map(p => {
      const taskStat = db.prepare(`
        SELECT COUNT(*) AS total,
               SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) AS done
        FROM tasks WHERE projectId = ?
      `).get(p.id);
      const taskCompletion = taskStat.total > 0 ? Math.round(taskStat.done / taskStat.total * 100) : 0;

      const openRisks = db.prepare(`
        SELECT COUNT(*) AS c FROM risks
        WHERE projectId = ? AND status NOT IN ('resolved','closed')
      `).get(p.id).c;

      const resUtil = db.prepare(`
        SELECT AVG(CASE WHEN allocated > 0 THEN used/allocated*100 ELSE 0 END) AS avg
        FROM resources WHERE projectId = ?
      `).get(p.id);

      const budgetUsage = p.budget > 0 ? Math.round(p.spent / p.budget * 100) : 0;

      return {
        id: p.id,
        name: p.name,
        status: p.status,
        aiType: p.aiType,
        progress: p.progress,
        healthScore: p.healthScore,
        taskCompletion,
        openRisks,
        resourceUtilization: Math.round(resUtil.avg || 0),
        budgetUsage,
      };
    });

    res.json({ code: 0, data, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
