const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/activities - 活动日志列表（支持分页和筛选）
router.get('/', (req, res) => {
  try {
    const { page = 1, pageSize = 20, projectId, type, keyword } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);

    let where = '1=1';
    const params = [];

    if (projectId) {
      where += ' AND a.projectId = ?';
      params.push(Number(projectId));
    }
    if (type) {
      where += ' AND a.type = ?';
      params.push(type);
    }
    if (keyword) {
      where += ' AND (a.description LIKE ? OR p.name LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    const total = db.prepare(`SELECT COUNT(*) AS count FROM activities a LEFT JOIN projects p ON a.projectId = p.id WHERE ${where}`).get(...params).count;

    const activities = db.prepare(`
      SELECT a.id, a.projectId, a.type, a.description, a.user, a.createdAt,
             p.name AS projectName
      FROM activities a
      LEFT JOIN projects p ON a.projectId = p.id
      WHERE ${where}
      ORDER BY a.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(...params, Number(pageSize), offset);

    res.json({
      code: 0,
      data: { list: activities, total, page: Number(page), pageSize: Number(pageSize) },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/activities/stats - 活动统计
router.get('/stats', (req, res) => {
  try {
    const today = db.prepare("SELECT COUNT(*) AS count FROM activities WHERE date(createdAt) = date('now','localtime')").get().count;
    const thisWeek = db.prepare("SELECT COUNT(*) AS count FROM activities WHERE createdAt >= datetime('now','localtime','-7 days')").get().count;
    const typeStats = db.prepare(`
      SELECT type, COUNT(*) AS count FROM activities
      GROUP BY type ORDER BY count DESC LIMIT 10
    `).all();

    res.json({
      code: 0,
      data: { today, thisWeek, typeStats },
      message: 'success',
    });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
