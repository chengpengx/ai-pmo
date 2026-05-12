const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity } = require('../services/projectService');

// GET /api/projects/:projectId/datasets - 列表
const { requireWrite, requireAdmin } = require('../middleware/auth');
router.get('/', (req, res) => {
  try {
    const { status, type, format } = req.query;
    let sql = 'SELECT * FROM datasets WHERE projectId = ?';
    const params = [req.params.projectId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (type) { sql += ' AND type = ?'; params.push(type); }
    if (format) { sql += ' AND format = ?'; params.push(format); }
    sql += ' ORDER BY createdAt DESC';
    const rows = db.prepare(sql).all(...params);
    res.json({ code: 0, data: rows, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/datasets/stats - 统计
router.get('/stats', (req, res) => {
  try {
    const byType = db.prepare(`
      SELECT type, COUNT(*) as count FROM datasets WHERE projectId = ? GROUP BY type
    `).all(req.params.projectId);
    const byStatus = db.prepare(`
      SELECT status, COUNT(*) as count FROM datasets WHERE projectId = ? GROUP BY status
    `).all(req.params.projectId);
    const totalSize = db.prepare(`
      SELECT COALESCE(SUM(size), 0) as totalSize, COALESCE(SUM(recordCount), 0) as totalRecords,
             AVG(qualityScore) as avgQuality FROM datasets WHERE projectId = ?
    `).get(req.params.projectId);
    const total = byType.reduce((s, r) => s + r.count, 0);
    res.json({ code: 0, data: { byType, byStatus, total, ...totalSize }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/datasets - 创建
router.post('/', requireWrite(), (req, res) => {
  try {
    const { name, description, type, format, size, recordCount, storagePath,
            version, status, qualityScore, tags, owner } = req.body;
    if (!name) return res.json({ code: 1, message: '数据集名称不能为空' });
    const stmt = db.prepare(`
      INSERT INTO datasets (projectId, name, description, type, format, size, recordCount,
        storagePath, version, status, qualityScore, tags, owner)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.params.projectId, name, description || '', type || '训练集', format || 'csv',
      size || 0, recordCount || 0, storagePath || '', version || '1.0',
      status || '采集中', qualityScore || 0, tags || '', owner || ''
    );
    const id = result.lastInsertRowid;
    logActivity(req.params.projectId, 'dataset_created', `新增数据集「${name}」`);
    const row = db.prepare('SELECT * FROM datasets WHERE id = ?').get(id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/datasets/:id - 更新
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM datasets WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '数据集不存在' });
    const fields = [];
    const values = [];
    const allowed = ['name', 'description', 'type', 'format', 'size', 'recordCount',
      'storagePath', 'version', 'status', 'qualityScore', 'tags', 'owner'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    fields.push("updatedAt = datetime('now','localtime')");
    values.push(req.params.id);
    db.prepare(`UPDATE datasets SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'dataset_updated', `更新数据集「${existing.name}」`);
    const row = db.prepare('SELECT * FROM datasets WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/datasets/:id - 删除
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM datasets WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '数据集不存在' });
    db.prepare('DELETE FROM datasets WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'dataset_deleted', `删除数据集「${existing.name}」`);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;