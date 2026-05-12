const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/export/projects - 导出项目列表 CSV
router.get('/projects', (req, res) => {
  try {
    const projects = db.prepare(`
      SELECT id, name, description, status, priority, department,
             startDate, endDate, progress, healthScore,
             budget, spent, aiType, createdAt
      FROM projects ORDER BY id
    `).all();

    const headers = ['ID', '项目名称', '描述', '状态', '优先级', '部门',
      '开始日期', '结束日期', '进度(%)', '健康度', '预算(万)', '已支出(万)', 'AI类型', '创建时间'];

    const statusMap = { draft: '未启动', active: '进行中', paused: '已暂停', completed: '已完成' };
    const priorityMap = { high: '高', medium: '中', low: '低' };
    const aiTypeMap = { classification: '分类', generation: '生成式', embedding: '嵌入', agent: 'Agent', multimodal: '多模态', other: '其他' };

    const rows = projects.map(p => [
      p.id, p.name, p.description,
      statusMap[p.status] || p.status,
      priorityMap[p.priority] || p.priority,
      p.department,
      p.startDate || '', p.endDate || '',
      p.progress, p.healthScore,
      (p.budget / 10000).toFixed(2),
      (p.spent / 10000).toFixed(2),
      aiTypeMap[p.aiType] || p.aiType,
      p.createdAt,
    ]);

    const csv = [headers, ...rows].map(r =>
      r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=projects_export.csv');
    // BOM for Excel
    res.send('\uFEFF' + csv);
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/export/risks - 导出风险清单 CSV
router.get('/risks', (req, res) => {
  try {
    const risks = db.prepare(`
      SELECT r.id, r.title, r.description, r.probability, r.impact,
             r.status, r.riskCategory, r.mitigation, r.owner, r.dueDate,
             p.name AS projectName
      FROM risks r
      LEFT JOIN projects p ON r.projectId = p.id
      ORDER BY r.impact DESC, r.probability DESC
    `).all();

    const headers = ['ID', '项目', '风险描述', '概率', '影响', '状态', '类别', '缓解措施', '负责人', '截止日期'];
    const probMap = { low: '低', medium: '中', high: '高' };
    const statusMap = { identified: '已识别', mitigating: '缓解中', escalated: '已升级', resolved: '已解决', closed: '已关闭' };

    const rows = risks.map(r => [
      r.id, r.projectName || '', r.title,
      probMap[r.probability] || r.probability,
      probMap[r.impact] || r.impact,
      statusMap[r.status] || r.status,
      r.riskCategory, r.mitigation, r.owner, r.dueDate || '',
    ]);

    const csv = [headers, ...rows].map(r =>
      r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=risks_export.csv');
    res.send('\uFEFF' + csv);
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
