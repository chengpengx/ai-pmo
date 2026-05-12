const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/requirements - 跨项目查询需求列表
router.get('/', (req, res) => {
  try {
    const { status, type, priority, projectId } = req.query;
    let sql = `
      SELECT r.*, p.name AS projectName, p.department AS projectDepartment
      FROM requirements r
      LEFT JOIN projects p ON r.projectId = p.id
      WHERE 1=1
    `;
    const params = [];
    if (projectId) { sql += ' AND r.projectId = ?'; params.push(projectId); }
    if (status) { sql += ' AND r.status = ?'; params.push(status); }
    if (type) { sql += ' AND r.type = ?'; params.push(type); }
    if (priority) { sql += ' AND r.priority = ?'; params.push(priority); }
    sql += ' ORDER BY r.createdAt DESC';
    const rows = db.prepare(sql).all(...params);
    res.json({ code: 0, data: rows, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/requirements/:id - 单条需求详情（含所属项目信息）
router.get('/:id', (req, res) => {
  try {
    const row = db.prepare(`
      SELECT r.*, p.name AS projectName, p.department AS projectDepartment
      FROM requirements r
      LEFT JOIN projects p ON r.projectId = p.id
      WHERE r.id = ?
    `).get(req.params.id);
    if (!row) return res.json({ code: 1, message: '需求不存在' });
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/requirements/:id/logs - 需求流转历史
router.get('/:id/logs', (req, res) => {
  try {
    const requirement = db.prepare('SELECT * FROM requirements WHERE id = ?').get(req.params.id);
    if (!requirement) return res.json({ code: 1, message: '需求不存在' });
    const logs = db.prepare(`
      SELECT * FROM activities
      WHERE projectId = ? AND (detail LIKE ? OR detail LIKE ?)
      ORDER BY timestamp DESC
    `).all(requirement.projectId, `%${requirement.title}%`, `%需求%`);
    res.json({ code: 0, data: logs, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
