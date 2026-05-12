const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity, recalcProject } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET /api/projects/:projectId/phases - 获取阶段列表
router.get('/', (req, res) => {
  try {
    const phases = db.prepare('SELECT * FROM phases WHERE projectId = ? ORDER BY `order` ASC').all(req.params.projectId);
    res.json({ code: 0, data: phases, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/phases - 创建阶段
router.post('/', requireWrite(), (req, res) => {
  try {
    const { name, order, status, type } = req.body;
    if (!name) return res.json({ code: 1, message: '阶段名称不能为空' });
    const stmt = db.prepare('INSERT INTO phases (projectId, name, `order`, status, type) VALUES (?, ?, ?, ?, ?)');
    const result = stmt.run(req.params.projectId, name, order || 0, status || 'not_started', type || 'general');
    const phaseId = result.lastInsertRowid;
    logActivity(req.params.projectId, 'phase_created', `新增阶段「${name}」`);
    recalcProject(req.params.projectId);
    const phase = db.prepare('SELECT * FROM phases WHERE id = ?').get(phaseId);
    res.json({ code: 0, data: phase, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/phases/reorder - 批量调整顺序
router.put('/reorder', requireWrite(), (req, res) => {
  try {
    const { orders } = req.body;
    if (!Array.isArray(orders)) return res.json({ code: 1, message: 'orders 必须是数组' });
    const update = db.prepare('UPDATE phases SET `order` = ? WHERE id = ?');
    const tx = db.transaction(() => {
      for (const item of orders) {
        update.run(item.order, item.id);
      }
    });
    tx();
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/phases/:id - 更新阶段
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM phases WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '阶段不存在' });

    const fields = [];
    const values = [];
    const allowed = ['name', 'order', 'status', 'type'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`\`${key}\` = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    values.push(req.params.id);
    db.prepare(`UPDATE phases SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'phase_updated', `更新阶段「${existing.name}」`);
    recalcProject(req.params.projectId);
    const phase = db.prepare('SELECT * FROM phases WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: phase, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/phases/:id - 删除阶段
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM phases WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '阶段不存在' });
    db.prepare('DELETE FROM phases WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'phase_deleted', `删除阶段「${existing.name}」`);
    recalcProject(req.params.projectId);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
