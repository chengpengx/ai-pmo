const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET /api/projects/:projectId/metrics - 列表
router.get('/', (req, res) => {
  try {
    const metrics = db.prepare('SELECT * FROM metrics WHERE projectId = ? ORDER BY recordDate ASC').all(req.params.projectId);
    res.json({ code: 0, data: metrics, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/metrics - 创建
router.post('/', requireWrite(), (req, res) => {
  try {
    const { name, value, target, unit, trend, category, recordDate } = req.body;
    if (!name) return res.json({ code: 1, message: '指标名称不能为空' });
    const stmt = db.prepare(`
      INSERT INTO metrics (projectId, name, value, target, unit, trend, category, recordDate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.params.projectId,
      name,
      value || 0,
      target || 0,
      unit || '',
      trend || 'stable',
      category || 'other',
      recordDate || null
    );
    const metric = db.prepare('SELECT * FROM metrics WHERE id = ?').get(result.lastInsertRowid);
    res.json({ code: 0, data: metric, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/metrics/:id - 更新
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM metrics WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '指标不存在' });

    const fields = [];
    const values = [];
    const allowed = ['name', 'value', 'target', 'unit', 'trend', 'category', 'recordDate'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    values.push(req.params.id);
    db.prepare(`UPDATE metrics SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    const metric = db.prepare('SELECT * FROM metrics WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: metric, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/metrics/:id - 删除
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM metrics WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '指标不存在' });
    db.prepare('DELETE FROM metrics WHERE id = ?').run(req.params.id);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
