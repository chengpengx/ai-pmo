const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/badcases - 跨项目查询badcase列表
const { requireWrite, requireAdmin } = require('../middleware/auth');
router.get('/', (req, res) => {
  try {
    const { status, category, severity, domain, intent, projectId, keyword } = req.query;
    let sql = `
      SELECT b.*, p.name AS projectName, p.department AS projectDepartment
      FROM badcases b
      LEFT JOIN projects p ON b.projectId = p.id
      WHERE 1=1
    `;
    const params = [];
    if (projectId) { sql += ' AND b.projectId = ?'; params.push(projectId); }
    if (status) { sql += ' AND b.status = ?'; params.push(status); }
    if (category) { sql += ' AND b.category = ?'; params.push(category); }
    if (severity) { sql += ' AND b.severity = ?'; params.push(severity); }
    if (domain) { sql += ' AND b.domain = ?'; params.push(domain); }
    if (intent) { sql += ' AND b.intent = ?'; params.push(intent); }
    if (keyword) { sql += ' AND (b.title LIKE ? OR b.description LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }
    sql += ' ORDER BY b.createdAt DESC';
    const rows = db.prepare(sql).all(...params);
    res.json({ code: 0, data: rows, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/badcases - 创建badcase
router.post('/', requireWrite(), (req, res) => {
  try {
    const { projectId, title, description, category, severity, status, input, expectedOutput,
            actualOutput, modelVersion, frequency, assignee, analysis, resolution,
            relatedDefectId, datasetId, domain, intent } = req.body;
    if (!title || !projectId) return res.json({ code: 1, message: '标题和项目不能为空' });
    const stmt = db.prepare(`
      INSERT INTO badcases (projectId, title, description, category, severity, status, input,
        expectedOutput, actualOutput, modelVersion, frequency, assignee, analysis, resolution,
        relatedDefectId, datasetId, domain, intent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      projectId, title, description || '', category || '其他', severity || 'minor',
      status || '待分析', input || '', expectedOutput || '', actualOutput || '',
      modelVersion || '', frequency || '偶发', assignee || '', analysis || '', resolution || '',
      relatedDefectId || null, datasetId || null, domain || '', intent || ''
    );
    const id = result.lastInsertRowid;
    const row = db.prepare('SELECT b.*, p.name AS projectName, p.department AS projectDepartment FROM badcases b LEFT JOIN projects p ON b.projectId = p.id WHERE b.id = ?').get(id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// PUT /api/badcases/:id - 更新badcase
router.put('/:id', requireWrite(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM badcases WHERE id = ?').get(req.params.id);
    if (!existing) return res.json({ code: 1, message: 'Badcase不存在' });
    const fields = [];
    const values = [];
    const allowed = ['title', 'description', 'category', 'severity', 'status', 'input',
      'expectedOutput', 'actualOutput', 'modelVersion', 'frequency', 'assignee',
      'analysis', 'resolution', 'relatedDefectId', 'datasetId', 'domain', 'intent', 'projectId'];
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
    const row = db.prepare('SELECT b.*, p.name AS projectName, p.department AS projectDepartment FROM badcases b LEFT JOIN projects p ON b.projectId = p.id WHERE b.id = ?').get(req.params.id);
    res.json({ code: 0, data: row, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/badcases/:id - 删除badcase
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM badcases WHERE id = ?').get(req.params.id);
    if (!existing) return res.json({ code: 1, message: 'Badcase不存在' });
    db.prepare('DELETE FROM badcases WHERE id = ?').run(req.params.id);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/badcases/heatmap - 多维可视化热力图数据
// 支持 ?startDate=2026-01-01&endDate=2026-03-31 时间筛选
router.get('/heatmap', (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let whereClause = 'WHERE 1=1';
    const params = [];
    if (startDate) { whereClause += ' AND createdAt >= ?'; params.push(startDate); }
    if (endDate) { whereClause += " AND createdAt <= ? || createdAt LIKE ? || createdAt < ?"; params.push(endDate + ' 23:59:59', endDate + '%', endDate); }

    const raw = db.prepare(`
      SELECT
        COALESCE(NULLIF(domain, ''), '未分类') AS domain,
        COALESCE(NULLIF(intent, ''), '未分类') AS intent,
        COUNT(*) AS total,
        SUM(CASE WHEN status != '已忽略' THEN 1 ELSE 0 END) AS badcaseCount,
        AVG(CASE severity
          WHEN 'critical' THEN 1.0
          WHEN 'major' THEN 0.7
          WHEN 'minor' THEN 0.3
          ELSE 0.3
        END) AS adversarialScore
      FROM badcases
      ${whereClause}
      GROUP BY domain, intent
    `).all(...params);

    const domainSet = new Set();
    const intentSet = new Set();
    const cellMap = new Map();

    for (const row of raw) {
      domainSet.add(row.domain);
      intentSet.add(row.intent);
      cellMap.set(`${row.domain}__${row.intent}`, {
        queryCount: row.total,
        badcaseCount: row.badcaseCount,
        adversarialScore: Math.round((row.adversarialScore || 0) * 100) / 100,
      });
    }

    const domains = Array.from(domainSet).sort();
    const intents = Array.from(intentSet).sort();

    // 计算排名用于前端颜色映射
    // 策略：先取 Query Top N，再在 Top N 内部按 badcase 率排名
    // 红 = Query Top N 且 Badcase 率 Top 5（高流量 + 高问题率 = 危险区）
    // 绿 = Query Top N 且 Badcase 率 Bottom 5（高流量 + 低问题率 = 健康区）
    const allCells = Array.from(cellMap.values());
    const sortedByQuery = [...allCells].sort((a, b) => b.queryCount - a.queryCount);
    const topN = 10;
    const topQueryCells = sortedByQuery.slice(0, topN);

    // 用 key 标记，避免对象引用失效
    const topQueryKeys = new Set();
    for (const c of topQueryCells) {
      // 反查 domain 和 intent
      for (const [k, v] of cellMap) {
        if (v === c) { topQueryKeys.add(k); break; }
      }
    }

    // 在 top N 内部按 badcase 率排名
    const topByRate = [...topQueryCells].sort((a, b) => {
      const ra = a.queryCount > 0 ? a.badcaseCount / a.queryCount : 0;
      const rb = b.queryCount > 0 ? b.badcaseCount / b.queryCount : 0;
      return rb - ra;
    });
    const redKeys = new Set();
    const greenKeys = new Set();
    for (const c of topByRate.slice(0, 5)) {
      for (const [k, v] of cellMap) { if (v === c) { redKeys.add(k); break; } }
    }
    for (const c of topByRate.slice(-5)) {
      for (const [k, v] of cellMap) { if (v === c) { greenKeys.add(k); break; } }
    }

    const matrix = intents.map(intent =>
      domains.map(domain => {
        const cell = cellMap.get(`${domain}__${intent}`) || { queryCount: 0, badcaseCount: 0, adversarialScore: 0 };
        const key = `${domain}__${intent}`;
        let colorLevel = 0;
        if (topQueryKeys.has(key)) {
          if (redKeys.has(key)) colorLevel = 2;
          else if (greenKeys.has(key)) colorLevel = -1;
          else colorLevel = 1;
        } else if (cell.queryCount > 0) {
          colorLevel = 1;
        }
        return { ...cell, colorLevel };
      })
    );

    res.json({ code: 0, data: { domains, intents, matrix }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
