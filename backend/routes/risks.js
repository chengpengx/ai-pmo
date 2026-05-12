const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { logActivity, recalcProject } = require('../services/projectService');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET /api/projects/:projectId/risks - 列表
router.get('/', (req, res) => {
  try {
    const risks = db.prepare('SELECT * FROM risks WHERE projectId = ? ORDER BY createdAt DESC').all(req.params.projectId);
    res.json({ code: 0, data: risks, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/risks - 创建（admin + editor）
router.post('/', requireWrite(), (req, res) => {
  try {
    const { title, description, probability, impact, status, riskCategory, mitigation, owner, dueDate } = req.body;
    if (!title) return res.json({ code: 1, message: '风险标题不能为空' });
    const stmt = db.prepare(`
      INSERT INTO risks (projectId, title, description, probability, impact, status, riskCategory, mitigation, owner, dueDate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.params.projectId,
      title,
      description || '',
      probability || 'medium',
      impact || 'medium',
      status || 'identified',
      riskCategory || 'other',
      mitigation || '',
      owner || '',
      dueDate || null
    );
    const riskId = result.lastInsertRowid;
    logActivity(req.params.projectId, 'risk_created', `新增风险「${title}」`);
    recalcProject(req.params.projectId);
    const risk = db.prepare('SELECT * FROM risks WHERE id = ?').get(riskId);
    res.json({ code: 0, data: risk, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/risks/:id - 更新（admin + editor）
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM risks WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '风险不存在' });

    const fields = [];
    const values = [];
    const allowed = ['title', 'description', 'probability', 'impact', 'status', 'riskCategory', 'mitigation', 'owner', 'dueDate', 'rootCause', 'impactDescription', 'contingencyPlan', 'reviewFrequency', 'relatedMilestoneId'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    fields.push('updatedAt = datetime("now","localtime")');
    if (fields.length <= 1) return res.json({ code: 1, message: '没有可更新的字段' });
    values.push(req.params.id);
    db.prepare(`UPDATE risks SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    logActivity(req.params.projectId, 'risk_updated', `更新风险「${existing.title}」`);
    recalcProject(req.params.projectId);
    const risk = db.prepare('SELECT * FROM risks WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: risk, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/risks/:id - 删除（仅 admin）
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM risks WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '风险不存在' });
    db.prepare('DELETE FROM risks WHERE id = ?').run(req.params.id);
    logActivity(req.params.projectId, 'risk_deleted', `删除风险「${existing.title}」`);
    recalcProject(req.params.projectId);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/projects/:projectId/risks/stats - 风险统计
router.get('/stats', (req, res) => {
  try {
    const risks = db.prepare('SELECT * FROM risks WHERE projectId = ?').all(req.params.projectId);
    const byStatus = {}; const byProbability = {}; const byImpact = {}; const byCategory = {};
    for (const r of risks) {
      byStatus[r.status] = (byStatus[r.status] || 0) + 1;
      byProbability[r.probability] = (byProbability[r.probability] || 0) + 1;
      byImpact[r.impact] = (byImpact[r.impact] || 0) + 1;
      byCategory[r.riskCategory] = (byCategory[r.riskCategory] || 0) + 1;
    }
    // 近30天新增
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const recentNew = db.prepare("SELECT COUNT(*) AS cnt FROM risks WHERE projectId = ? AND createdAt >= ?").get(req.params.projectId, thirtyDaysAgo).cnt;
    res.json({ code: 0, data: { byStatus, byProbability, byImpact, byCategory, recentNew, total: risks.length }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/risks/:id/review - 标记复查（admin + editor）
router.put('/:id/review', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM risks WHERE id = ? AND projectId = ?').get(req.params.id, req.params.projectId);
    if (!existing) return res.json({ code: 1, message: '风险不存在' });
    db.prepare("UPDATE risks SET lastReviewedAt = datetime('now','localtime'), updatedAt = datetime('now','localtime') WHERE id = ?").run(req.params.id);
    logActivity(req.params.projectId, 'risk_reviewed', `复查风险「${existing.title}」`);
    const risk = db.prepare('SELECT * FROM risks WHERE id = ?').get(req.params.id);
    res.json({ code: 0, data: risk, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
