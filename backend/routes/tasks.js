const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity, recalcProject } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET /api/projects/:projectId/tasks - 列表
router.get('/', (req, res) => {
  try {
    const { status, phaseId } = req.query;
    let sql = 'SELECT * FROM tasks WHERE projectId = ?';
    const params = [req.params.projectId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (phaseId) { sql += ' AND phaseId = ?'; params.push(phaseId); }
    sql += ' ORDER BY dueDate ASC';
    const tasks = db.prepare(sql).all(...params);
    res.json({ code: 0, data: tasks, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/tasks - 创建（admin + editor）
router.post('/', requireWrite(), (req, res) => {
  try {
    const { phaseId, name, description, status, assignee, priority, startDate, dueDate, estimatedHours, taskType } = req.body;
    if (!name) return res.json({ code: 1, message: '任务名称不能为空' });
    const stmt = db.prepare(`
      INSERT INTO tasks (phaseId, projectId, name, description, status, assignee, priority, startDate, dueDate, estimatedHours, taskType)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      phaseId || null,
      req.params.projectId,
      name,
      description || '',
      status || 'todo',
      assignee || '',
      priority || 'medium',
      startDate || null,
      dueDate || null,
      estimatedHours || 0,
      taskType || 'general'
    );
    const taskId = result.lastInsertRowid;
    logActivity(req.params.projectId, 'task_created', `新增任务「${name}」`);
    recalcProject(req.params.projectId);
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    res.json({ code: 0, data: task, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/tasks/:id - 更新（admin + editor）
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '任务不存在' });

    const fields = [];
    const values = [];
    const allowed = ['phaseId', 'name', 'description', 'status', 'assignee', 'priority', 'startDate', 'dueDate', 'estimatedHours', 'actualHours', 'taskType'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    values.push(req.params.id);
    db.prepare(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'task_updated', `更新任务「${existing.name}」`);
    recalcProject(req.params.projectId);
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: task, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/tasks/:id - 删除（仅 admin）
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '任务不存在' });
    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'task_deleted', `删除任务「${existing.name}」`);
    recalcProject(req.params.projectId);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/tasks/:id/metrics - 更新 AI 指标（admin + editor）
router.put('/:id/metrics', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '任务不存在' });

    const { aiMetrics } = req.body;
    if (!Array.isArray(aiMetrics)) return res.json({ code: 1, message: 'aiMetrics 必须是数组' });

    db.prepare('UPDATE tasks SET aiMetrics = ? WHERE id = ?').run(JSON.stringify(aiMetrics), req.params.id);
    logActivity(req.params.projectId, 'metrics_updated', `更新任务「${existing.name}」的AI指标`);
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: task, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
