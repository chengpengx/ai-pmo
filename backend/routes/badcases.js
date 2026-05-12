const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity } = require('../services/projectService');

// GET /api/projects/:projectId/badcases - 列表
const { requireWrite, requireAdmin } = require('../middleware/auth');
router.get('/', (req, res) => {
  try {
    const { status, category, severity } = req.query;
    let sql = 'SELECT * FROM badcases WHERE projectId = ?';
    const params = [req.params.projectId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (category) { sql += ' AND category = ?'; params.push(category); }
    if (severity) { sql += ' AND severity = ?'; params.push(severity); }
    sql += ' ORDER BY createdAt DESC';
    const rows = db.prepare(sql).all(...params);
    res.json({ code: 0, data: rows, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/badcases/stats - 统计
router.get('/stats', (req, res) => {
  try {
    const byCategory = db.prepare(`
      SELECT category, COUNT(*) as count FROM badcases WHERE projectId = ? GROUP BY category
    `).all(req.params.projectId);
    const byStatus = db.prepare(`
      SELECT status, COUNT(*) as count FROM badcases WHERE projectId = ? GROUP BY status
    `).all(req.params.projectId);
    const bySeverity = db.prepare(`
      SELECT severity, COUNT(*) as count FROM badcases WHERE projectId = ? GROUP BY severity
    `).all(req.params.projectId);
    const total = byCategory.reduce((s, r) => s + r.count, 0);
    res.json({ code: 0, data: { byCategory, byStatus, bySeverity, total }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/badcases - 创建
router.post('/', requireWrite(), (req, res) => {
  try {
    const { title, description, category, severity, status, input, expectedOutput,
            actualOutput, modelVersion, frequency, assignee, analysis, resolution,
            relatedDefectId, datasetId, domain, intent } = req.body;
    if (!title) return res.json({ code: 1, message: 'Badcase标题不能为空' });
    const stmt = db.prepare(`
      INSERT INTO badcases (projectId, title, description, category, severity, status, input,
        expectedOutput, actualOutput, modelVersion, frequency, assignee, analysis, resolution,
        relatedDefectId, datasetId, domain, intent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.params.projectId, title, description || '', category || '其他', severity || 'minor',
      status || '待分析', input || '', expectedOutput || '', actualOutput || '',
      modelVersion || '', frequency || '偶发', assignee || '', analysis || '', resolution || '',
      relatedDefectId || null, datasetId || null, domain || '', intent || ''
    );
    const id = result.lastInsertRowid;
    logActivity(req.params.projectId, 'badcase_created', `新增Badcase「${title}」`);
    const row = db.prepare('SELECT * FROM badcases WHERE id = ?').get(id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/badcases/:id - 更新
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM badcases WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: 'Badcase不存在' });
    const fields = [];
    const values = [];
    const allowed = ['title', 'description', 'category', 'severity', 'status', 'input',
      'expectedOutput', 'actualOutput', 'modelVersion', 'frequency', 'assignee',
      'analysis', 'resolution', 'relatedDefectId', 'datasetId', 'domain', 'intent'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    fields.push("updatedAt = datetime('now','localtime')");
    values.push(req.params.id);
    db.prepare(`UPDATE badcases SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'badcase_updated', `更新Badcase「${existing.title}」`);
    const row = db.prepare('SELECT * FROM badcases WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/badcases/:id - 删除
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM badcases WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: 'Badcase不存在' });
    db.prepare('DELETE FROM badcases WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'badcase_deleted', `删除Badcase「${existing.title}」`);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;