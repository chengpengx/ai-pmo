const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// 需求状态流转合法路径
const REQUIREMENT_TRANSITIONS = {
  '草稿': ['评审中'],
  '评审中': ['已批准', '已拒绝'],
  '已批准': ['已实现'],
  '已拒绝': ['草稿'],
  '已实现': ['已验证'],
  '已验证': ['已关闭'],
};

// 需求完整流程步骤（用于前端展示）
const REQUIREMENT_STEPS = ['草稿', '评审中', '已批准', '已实现', '已验证', '已关闭'];

// GET /api/projects/:projectId/requirements - 列表
router.get('/', (req, res) => {
  try {
    const { status, type, priority } = req.query;
    let sql = 'SELECT * FROM requirements WHERE projectId = ?';
    const params = [req.params.projectId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (type) { sql += ' AND type = ?'; params.push(type); }
    if (priority) { sql += ' AND priority = ?'; params.push(priority); }
    sql += ' ORDER BY createdAt DESC';
    const rows = db.prepare(sql).all(...params);
    res.json({ code: 0, data: rows, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/requirements/transitions - 获取流转配置
router.get('/transitions', (_req, res) => {
  res.json({
    code: 0,
    data: { transitions: REQUIREMENT_TRANSITIONS, steps: REQUIREMENT_STEPS },
    message: 'success',
  });
});

// POST /api/projects/:projectId/requirements - 创建
router.post('/', requireWrite(), (req, res) => {
  try {
    const { title, description, type, priority, status, source, acceptanceCriteria, assignee, reviewer, startDate, dueDate, complexity, tags, relatedTaskId } = req.body;
    if (!title) return res.json({ code: 1, message: '需求标题不能为空' });
    const stmt = db.prepare(`
      INSERT INTO requirements (projectId, title, description, type, priority, status, source, acceptanceCriteria, assignee, reviewer, startDate, dueDate, complexity, tags, relatedTaskId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.params.projectId, title, description || '', type || '功能需求', priority || 'medium',
      status || '草稿', source || '', acceptanceCriteria || '', assignee || '', reviewer || '',
      startDate || null, dueDate || null, complexity || 'low', tags || '', relatedTaskId || null
    );
    const id = result.lastInsertRowid;
    logActivity(req.params.projectId, 'requirement_created', `新增需求「${title}」`);
    const row = db.prepare('SELECT * FROM requirements WHERE id = ?').get(id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/requirements/:id - 更新
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM requirements WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '需求不存在' });
    const fields = [];
    const values = [];
    const allowed = ['title', 'description', 'type', 'priority', 'status', 'source', 'acceptanceCriteria', 'assignee', 'reviewer', 'startDate', 'dueDate', 'complexity', 'tags', 'relatedTaskId'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    fields.push("updatedAt = datetime('now','localtime')");
    values.push(req.params.id);
    db.prepare(`UPDATE requirements SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'requirement_updated', `更新需求「${existing.title}」`);
    const row = db.prepare('SELECT * FROM requirements WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/requirements/:id/transition - 状态流转
router.put('/:id/transition', requireWrite(), (req, res) => {
  try {
    const { toStatus, comment } = req.body;
    if (!toStatus) return res.json({ code: 1, message: '目标状态不能为空' });

    const existing = db.prepare('SELECT * FROM requirements WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '需求不存在' });

    const allowedTargets = REQUIREMENT_TRANSITIONS[existing.status];
    if (!allowedTargets) return res.json({ code: 1, message: `当前状态「${existing.status}」不允许流转` });
    if (!allowedTargets.includes(toStatus)) return res.json({ code: 1, message: `不允许从「${existing.status}」流转到「${toStatus}」，合法目标：${allowedTargets.join('、')}` });

    // 写入流转日志
    db.prepare(`
      INSERT INTO requirement_logs (requirementId, fromStatus, toStatus, operator, comment)
      VALUES (?, ?, ?, ?, ?)
    `).run(existing.id, existing.status, toStatus, req.body.operator || '', comment || '');

    // 更新需求状态
    db.prepare("UPDATE requirements SET status = ?, updatedAt = datetime('now','localtime') WHERE id = ?").run(toStatus, existing.id);

    logActivity(req.params.projectId, 'requirement_transitioned', `需求「${existing.title}」从「${existing.status}」流转到「${toStatus}」`);

    const row = db.prepare('SELECT * FROM requirements WHERE id = ?').get(existing.id);
    const log = db.prepare('SELECT * FROM requirement_logs WHERE id = last_insert_rowid()').get();

    res.json({ code: 0, data: { requirement: row, log }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/requirements/:id/logs - 流转记录
router.get('/:id/logs', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM requirements WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '需求不存在' });

    const logs = db.prepare('SELECT * FROM requirement_logs WHERE requirementId = ? ORDER BY createdAt ASC').all(req.params.id);
    res.json({ code: 0, data: logs, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/requirements/:id - 删除
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM requirements WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '需求不存在' });
    db.prepare('DELETE FROM requirements WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'requirement_deleted', `删除需求「${existing.title}」`);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
