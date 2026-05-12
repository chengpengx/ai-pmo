const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET 列表
router.get('/', (req, res) => {
  try {
    let sql = 'SELECT * FROM members WHERE projectId = ?';
    const params = [req.params.projectId];
    if (req.query.role) { sql += ' AND role = ?'; params.push(req.query.role); }
    if (req.query.status) { sql += ' AND status = ?'; params.push(req.query.status); }
    sql += ' ORDER BY role ASC, name ASC';
    const rows = db.prepare(sql).all(...params);
    res.json({ code: 0, data: rows, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST
router.post('/', requireWrite(), (req, res) => {
  try {
    const { name, role, department, email, phone, joinDate, leaveDate, status, responsibility, avatar } = req.body;
    if (!name) return res.json({ code: 1, message: '成员姓名不能为空' });
    const userId = req.body.userId || ('user_' + Date.now());
    const result = db.prepare(`
      INSERT INTO members (projectId, userId, name, role, department, email, phone, joinDate, leaveDate, status, responsibility, avatar)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.params.projectId, userId, name, role || 'other', department || '', email || '', phone || '',
      joinDate || null, leaveDate || null, status || 'active', responsibility || '', avatar || ''
    );
    logActivity(req.params.projectId, 'member_added', '添加团队成员「' + name + '」');
    const row = db.prepare('SELECT * FROM members WHERE id = ?').get(result.lastInsertRowid);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM members WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '成员不存在' });
    const fields = []; const values = [];
    const allowed = ['name', 'userId', 'role', 'department', 'email', 'phone', 'joinDate', 'leaveDate', 'status', 'responsibility', 'avatar'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) { fields.push(key + ' = ?'); values.push(req.body[key]); }
    }
    if (!fields.length) return res.json({ code: 1, message: '没有可更新的字段' });
    fields.push("updatedAt = datetime('now','localtime')");
    values.push(req.params.id);
    db.prepare('UPDATE members SET ' + fields.join(', ') + ' WHERE id = ?').run(...values);
    const row = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM members WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '成员不存在' });
    db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'member_removed', '移除团队成员「' + existing.name + '」');
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
