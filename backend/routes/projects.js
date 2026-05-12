const express = require('express');
const router = express.Router();
const db = require('../db');
const { logActivity, recalcProject } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET /api/projects - 列表
router.get('/', (req, res) => {
  try {
    const { department, status } = req.query;
    let sql = 'SELECT * FROM projects WHERE 1=1';
    const params = [];
    if (department) { sql += ' AND department = ?'; params.push(department); }
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY updatedAt DESC';
    const projects = db.prepare(sql).all(...params);
    res.json({ code: 0, data: projects, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:id - 详情
router.get('/:id', (req, res) => {
  try {
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.json({ code: 1, message: '项目不存在' });

    const phases = db.prepare('SELECT * FROM phases WHERE projectId = ? ORDER BY `order` ASC').all(project.id);
    const tasks = db.prepare('SELECT * FROM tasks WHERE projectId = ?').all(project.id);
    const risks = db.prepare('SELECT * FROM risks WHERE projectId = ?').all(project.id);
    const resources = db.prepare('SELECT * FROM resources WHERE projectId = ?').all(project.id);
    const metrics = db.prepare('SELECT * FROM metrics WHERE projectId = ? ORDER BY recordDate ASC').all(project.id);

    // 统计 — 匹配前端 ProjectStats: { totalTasks, completedTasks, totalRisks, resourceUtilization }
    const completedTasks = tasks.filter(t => t.status === 'done').length;
    const openRisks = risks.filter(r => !['resolved', 'closed'].includes(r.status)).length;
    let resourceUtilization = 0;
    if (resources.length > 0) {
      resourceUtilization = Math.round(
        resources.reduce((sum, r) => sum + (r.allocated > 0 ? (r.used / r.allocated) : 0), 0) / resources.length * 100
      );
    }
    const stats = {
      totalTasks: tasks.length,
      completedTasks,
      totalRisks: openRisks,
      resourceUtilization,
    };

    res.json({
      code: 0,
      data: { ...project, phases, stats },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects - 创建（admin + editor）
router.post('/', requireWrite(), (req, res) => {
  try {
    const { name, description, status, priority, department, startDate, endDate, aiType } = req.body;
    if (!name) return res.json({ code: 1, message: '项目名称不能为空' });
    const stmt = db.prepare(`
      INSERT INTO projects (name, description, status, priority, department, startDate, endDate, aiType)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      name,
      description || '',
      status || 'draft',
      priority || 'medium',
      department || '',
      startDate || null,
      endDate || null,
      aiType || 'other'
    );
    const projectId = result.lastInsertRowid;
    logActivity(projectId, 'created', `创建项目「${name}」`);
    recalcProject(projectId);
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    res.json({ code: 0, data: project, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:id - 更新（admin + editor）
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!existing) return res.json({ code: 1, message: '项目不存在' });

    const fields = [];
    const values = [];
    const allowed = ['name', 'description', 'status', 'priority', 'department', 'startDate', 'endDate', 'progress', 'healthScore', 'budget', 'spent', 'aiType'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    fields.push('updatedAt = datetime("now","localtime")');
    values.push(req.params.id);

    db.prepare(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.id, 'updated', `更新项目「${existing.name}」`);
    recalcProject(req.params.id);
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: project, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:id - 删除（仅 admin）
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!existing) return res.json({ code: 1, message: '项目不存在' });
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:id/health - 健康度明细
router.get('/:id/health', (req, res) => {
  try {
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.json({ code: 1, message: '项目不存在' });

    // Progress factor
    const progressScore = (project.progress / 100) * 40;

    // Risk factor
    const risks = db.prepare('SELECT probability, impact, status FROM risks WHERE projectId = ?').all(req.params.id);
    let riskDeduction = 0;
    const riskDetails = [];
    for (const r of risks) {
      if (r.status === 'resolved' || r.status === 'closed') continue;
      const probScore = r.probability === 'high' ? 3 : r.probability === 'medium' ? 2 : 1;
      const impScore = r.impact === 'high' ? 3 : r.impact === 'medium' ? 2 : 1;
      const deduction = probScore * impScore * 1.5;
      riskDeduction += deduction;
      riskDetails.push({ probability: r.probability, impact: r.impact, status: r.status, deduction });
    }
    const riskScore = Math.max(0, 30 - riskDeduction);

    // Budget factor
    let budgetScore = 30;
    let budgetRatio = 0;
    if (project.budget > 0) {
      budgetRatio = project.spent / project.budget;
      if (budgetRatio > 1.0) budgetScore = 5;
      else if (budgetRatio > 0.9) budgetScore = 15;
      else if (budgetRatio > 0.7) budgetScore = 25;
    }

    res.json({
      code: 0,
      data: {
        healthScore: project.healthScore,
        breakdown: {
          progress: { score: Math.round(progressScore), max: 40, label: '进度' },
          risk: { score: Math.round(riskScore), max: 30, label: '风险', details: riskDetails },
          budget: { score: Math.round(budgetScore), max: 30, label: '预算', ratio: Math.round(budgetRatio * 100) / 100 },
        },
      },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
