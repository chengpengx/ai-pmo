const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');

const MILESTONE_STATUS_MAP = { not_started: '未开始', in_progress: '进行中', completed: '已完成', delayed: '已延期', cancelled: '已取消' };
const MILESTONE_TYPE_MAP = { phase: '阶段交付', deliverable: '交付物', review: '评审点', release: '发布', approval: '审批', other: '其他' };

// GET /api/projects/:projectId/milestones
const { requireWrite, requireAdmin } = require('../middleware/auth');
router.get('/', (req, res) => {
  try {
    const pid = req.params.projectId;
    const list = db.prepare(`
      SELECT * FROM milestones WHERE projectId = ? ORDER BY plannedDate, id
    `).all(pid);
    // 统计
    const stats = {
      total: list.length,
      not_started: list.filter(m => m.status === 'not_started').length,
      in_progress: list.filter(m => m.status === 'in_progress').length,
      completed: list.filter(m => m.status === 'completed').length,
      delayed: list.filter(m => m.status === 'delayed').length,
    };
    res.json({ code: 0, data: { list, stats } });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/projects/:projectId/milestones
router.post('/', requireWrite(), (req, res) => {
  try {
    const pid = req.params.projectId;
    const { name, description, type, plannedDate, actualDate, deliverables, owner, progress, dependencies } = req.body;
    if (!name) return res.json({ code: 1, message: '里程碑名称不能为空' });
    const result = db.prepare(`
      INSERT INTO milestones (projectId, name, description, type, plannedDate, actualDate, deliverables, owner, progress, dependencies)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(pid, name, description || '', type || 'other', plannedDate || '', actualDate || '', deliverables || '', owner || '', progress || 0, dependencies || '');
    res.json({ code: 0, data: { id: result.lastInsertRowid }, message: '创建成功' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/projects/:projectId/milestones/:id
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const pid = req.params.projectId;
    const mid = req.params.id;
    const { name, description, type, status, plannedDate, actualDate, deliverables, owner, progress, dependencies } = req.body;
    const existing = db.prepare('SELECT id FROM milestones WHERE id = ? AND projectId = ?').get(mid, pid);
    if (!existing) return res.json({ code: 1, message: '里程碑不存在' });
    db.prepare(`
      UPDATE milestones SET name=?, description=?, type=?, status=?, plannedDate=?, actualDate=?,
        deliverables=?, owner=?, progress=?, dependencies=?, updatedAt=datetime('now','localtime')
      WHERE id = ? AND projectId = ?
    `).run(name, description, type, status, plannedDate, actualDate, deliverables, owner, progress, dependencies, mid, pid);
    res.json({ code: 0, message: '更新成功' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/projects/:projectId/milestones/:id
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const pid = req.params.projectId;
    const mid = req.params.id;
    const result = db.prepare('DELETE FROM milestones WHERE id = ? AND projectId = ?').run(mid, pid);
    if (result.changes === 0) return res.json({ code: 1, message: '里程碑不存在' });
    res.json({ code: 0, message: '删除成功' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
