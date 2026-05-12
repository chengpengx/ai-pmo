const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET /api/projects/:projectId/resources - 列表
router.get('/', (req, res) => {
  try {
    const resources = db.prepare('SELECT * FROM resources WHERE projectId = ? ORDER BY id ASC').all(req.params.projectId);
    res.json({ code: 0, data: resources, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/resources - 创建
router.post('/', requireWrite(), (req, res) => {
  try {
    const { name, type, allocated, used, unit, assignee, status } = req.body;
    if (!name) return res.json({ code: 1, message: '资源名称不能为空' });
    const stmt = db.prepare(`
      INSERT INTO resources (projectId, name, type, allocated, used, unit, assignee, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.params.projectId,
      name,
      type || 'human',
      allocated || 0,
      used || 0,
      unit || '',
      assignee || '',
      status || 'available'
    );
    const resourceId = result.lastInsertRowid;
    logActivity(req.params.projectId, 'resource_created', `新增资源「${name}」`);
    const resource = db.prepare('SELECT * FROM resources WHERE id = ?').get(resourceId);
    res.json({ code: 0, data: resource, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/resources/:id - 更新
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM resources WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '资源不存在' });

    const fields = [];
    const values = [];
    const allowed = ['name', 'type', 'allocated', 'used', 'unit', 'assignee', 'status'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    values.push(req.params.id);
    db.prepare(`UPDATE resources SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'resource_updated', `更新资源「${existing.name}」`);
    const resource = db.prepare('SELECT * FROM resources WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: resource, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/resources/:id - 删除
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM resources WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '资源不存在' });
    db.prepare('DELETE FROM resources WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'resource_deleted', `删除资源「${existing.name}」`);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
