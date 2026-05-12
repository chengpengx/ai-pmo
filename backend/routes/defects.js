const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// 缺陷状态流转合法路径
const DEFECT_TRANSITIONS = {
  '新建': ['已确认', '已拒绝'],
  '已确认': ['修复中'],
  '修复中': ['已修复'],
  '已修复': ['已验证', '修复中'],
  '已验证': ['已关闭'],
  '已关闭': [],
  '已拒绝': ['新建'],
};

// 缺陷完整流程步骤（用于前端展示）
const DEFECT_STEPS = ['新建', '已确认', '修复中', '已修复', '已验证', '已关闭'];

// GET /api/projects/:projectId/defects - 列表
router.get('/', (req, res) => {
  try {
    const { status, severity, priority } = req.query;
    let sql = 'SELECT * FROM defects WHERE projectId = ?';
    const params = [req.params.projectId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (severity) { sql += ' AND severity = ?'; params.push(severity); }
    if (priority) { sql += ' AND priority = ?'; params.push(priority); }
    sql += ' ORDER BY createdAt DESC';
    const rows = db.prepare(sql).all(...params);
    res.json({ code: 0, data: rows, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/defects/stats - 统计
router.get('/stats', (req, res) => {
  try {
    const bySeverity = db.prepare(`
      SELECT severity, COUNT(*) as count FROM defects WHERE projectId = ? GROUP BY severity
    `).all(req.params.projectId);
    const byStatus = db.prepare(`
      SELECT status, COUNT(*) as count FROM defects WHERE projectId = ? GROUP BY status
    `).all(req.params.projectId);
    const total = bySeverity.reduce((s, r) => s + r.count, 0);
    res.json({ code: 0, data: { bySeverity, byStatus, total }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/defects/transitions - 获取流转配置
router.get('/transitions', (_req, res) => {
  res.json({
    code: 0,
    data: { transitions: DEFECT_TRANSITIONS, steps: DEFECT_STEPS },
    message: 'success',
  });
});

// POST /api/projects/:projectId/defects - 创建
router.post('/', requireWrite(), (req, res) => {
  try {
    const { title, description, severity, priority, status, reproducibility, environment,
            stepsToReproduce, expectedBehavior, actualBehavior, assignee, reporter,
            relatedRequirementId, relatedBadcaseId } = req.body;
    if (!title) return res.json({ code: 1, message: '缺陷标题不能为空' });
    const stmt = db.prepare(`
      INSERT INTO defects (projectId, title, description, severity, priority, status, reproducibility,
        environment, stepsToReproduce, expectedBehavior, actualBehavior, assignee, reporter,
        relatedRequirementId, relatedBadcaseId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.params.projectId, title, description || '', severity || 'major', priority || 'medium',
      status || '新建', reproducibility || '偶发', environment || '',
      stepsToReproduce || '', expectedBehavior || '', actualBehavior || '',
      assignee || '', reporter || '', relatedRequirementId || null, relatedBadcaseId || null
    );
    const id = result.lastInsertRowid;
    logActivity(req.params.projectId, 'defect_created', `新增缺陷「${title}」`);
    const row = db.prepare('SELECT * FROM defects WHERE id = ?').get(id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/defects/:id - 更新
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM defects WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '缺陷不存在' });
    const fields = [];
    const values = [];
    const allowed = ['title', 'description', 'severity', 'priority', 'status', 'reproducibility',
      'environment', 'stepsToReproduce', 'expectedBehavior', 'actualBehavior',
      'assignee', 'reporter', 'rootCause', 'resolution', 'relatedRequirementId', 'relatedBadcaseId'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    // 自动填充 resolvedAt
    const newStatus = req.body.status;
    const resolvedStatuses = ['已验证', '已关闭'];
    if (newStatus && resolvedStatuses.includes(newStatus) && !existing.resolvedAt) {
      fields.push("resolvedAt = datetime('now','localtime')");
    } else if (newStatus && !resolvedStatuses.includes(newStatus) && existing.resolvedAt) {
      fields.push('resolvedAt = NULL');
    }
    if (fields.length === 0) return res.json({ code: 1, message: '没有可更新的字段' });
    fields.push("updatedAt = datetime('now','localtime')");
    values.push(req.params.id);
    db.prepare(`UPDATE defects SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'defect_updated', `更新缺陷「${existing.title}」`);
    const row = db.prepare('SELECT * FROM defects WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/defects/:id/transition - 状态流转
router.put('/:id/transition', requireWrite(), (req, res) => {
  try {
    const { toStatus, comment } = req.body;
    if (!toStatus) return res.json({ code: 1, message: '目标状态不能为空' });

    const existing = db.prepare('SELECT * FROM defects WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '缺陷不存在' });

    const allowedTargets = DEFECT_TRANSITIONS[existing.status];
    if (!allowedTargets) return res.json({ code: 1, message: `当前状态「${existing.status}」不允许流转` });
    if (!allowedTargets.includes(toStatus)) return res.json({ code: 1, message: `不允许从「${existing.status}」流转到「${toStatus}」，合法目标：${allowedTargets.join('、')}` });

    // 写入流转日志
    db.prepare(`
      INSERT INTO defect_logs (defectId, fromStatus, toStatus, operator, comment)
      VALUES (?, ?, ?, ?, ?)
    `).run(existing.id, existing.status, toStatus, req.body.operator || '', comment || '');

    // 更新缺陷状态（已验证/已关闭时自动设 resolvedAt）
    const resolvedStatuses = ['已验证', '已关闭'];
    if (resolvedStatuses.includes(toStatus) && !existing.resolvedAt) {
      db.prepare("UPDATE defects SET status = ?, resolvedAt = datetime('now','localtime'), updatedAt = datetime('now','localtime') WHERE id = ?").run(toStatus, existing.id);
    } else {
      db.prepare("UPDATE defects SET status = ?, updatedAt = datetime('now','localtime') WHERE id = ?").run(toStatus, existing.id);
    }

    logActivity(req.params.projectId, 'defect_transitioned', `缺陷「${existing.title}」从「${existing.status}」流转到「${toStatus}」`);

    const row = db.prepare('SELECT * FROM defects WHERE id = ?').get(existing.id);
    const log = db.prepare('SELECT * FROM defect_logs WHERE id = last_insert_rowid()').get();

    res.json({ code: 0, data: { defect: row, log }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/defects/:id/logs - 流转记录
router.get('/:id/logs', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM defects WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '缺陷不存在' });

    const logs = db.prepare('SELECT * FROM defect_logs WHERE defectId = ? ORDER BY createdAt ASC').all(req.params.id);
    res.json({ code: 0, data: logs, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/defects/:id - 删除
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM defects WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '缺陷不存在' });
    db.prepare('DELETE FROM defects WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'defect_deleted', `删除缺陷「${existing.title}」`);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;