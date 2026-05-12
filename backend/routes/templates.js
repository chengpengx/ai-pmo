const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireWrite, requireAdmin } = require('../middleware/auth');

// GET /api/templates - 获取项目模板列表
router.get('/', (req, res) => {
  try {
    const templates = db.prepare(`
      SELECT id, name, description, aiType, phaseCount, taskCount, createdAt
      FROM templates ORDER BY createdAt DESC
    `).all();
    res.json({ code: 0, data: templates, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// GET /api/templates/:id - 获取模板详情（含阶段和任务模板）
router.get('/:id', (req, res) => {
  try {
    const tpl = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
    if (!tpl) return res.json({ code: 1, message: '模板不存在' });

    const phases = db.prepare('SELECT * FROM template_phases WHERE templateId = ? ORDER BY `order`').all(req.params.id);
    for (const ph of phases) {
      ph.tasks = db.prepare('SELECT * FROM template_tasks WHERE templatePhaseId = ?').all(ph.id);
    }

    res.json({ code: 0, data: { ...tpl, phases }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/templates - 从现有项目创建模板
router.post('/from-project/:projectId', requireWrite(), (req, res) => {
  try {
    const project = db.prepare('SELECT id, name, aiType, description FROM projects WHERE id = ?').get(req.params.projectId);
    if (!project) return res.json({ code: 1, message: '项目不存在' });

    const tplName = req.body.name || (project.name + ' 模板');

    // 创建模板
    const tplResult = db.prepare(
      'INSERT INTO templates (name, description, aiType, phaseCount, taskCount) VALUES (?, ?, ?, ?, ?)'
    ).run(tplName, req.body.description || project.description, project.aiType, 0, 0);

    const templateId = tplResult.lastInsertRowid;

    // 复制阶段
    const phases = db.prepare('SELECT * FROM phases WHERE projectId = ? ORDER BY `order`').all(project.id);
    let totalTasks = 0;

    for (const ph of phases) {
      const phResult = db.prepare(
        'INSERT INTO template_phases (templateId, name, `order`, type) VALUES (?, ?, ?, ?)'
      ).run(templateId, ph.name, ph.order, ph.type);

      // 复制该阶段下的任务
      const tasks = db.prepare('SELECT * FROM tasks WHERE phaseId = ?').all(ph.id);
      for (const t of tasks) {
        db.prepare(
          'INSERT INTO template_tasks (templatePhaseId, name, description, taskType, priority, estimatedHours) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(phResult.lastInsertRowid, t.name, t.description, t.taskType, t.priority, t.estimatedHours);
        totalTasks++;
      }
    }

    db.prepare('UPDATE templates SET phaseCount = ?, taskCount = ? WHERE id = ?')
      .run(phases.length, totalTasks, templateId);

    // 记录活动
    const { logActivity } = require('../services/projectService');
    logActivity(project.id, 'template_created', `从项目"${project.name}"创建模板"${tplName}"`);

    res.json({ code: 0, data: { id: templateId, name: tplName, phaseCount: phases.length, taskCount: totalTasks }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// POST /api/templates/:id/apply - 从模板创建新项目
router.post('/:id/apply', requireWrite(), (req, res) => {
  try {
    const tpl = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
    if (!tpl) return res.json({ code: 1, message: '模板不存在' });

    const projectName = req.body.name || (tpl.name + ' - 新项目');

    // 创建项目
    const projResult = db.prepare(`
      INSERT INTO projects (name, description, status, aiType, startDate, endDate, budget)
      VALUES (?, ?, 'draft', ?, ?, ?, ?)
    `).run(
      projectName,
      req.body.description || tpl.description || '',
      tpl.aiType,
      req.body.startDate || null,
      req.body.endDate || null,
      req.body.budget || 0
    );

    const projectId = projResult.lastInsertRowid;

    // 复制阶段和任务
    const phases = db.prepare('SELECT * FROM template_phases WHERE templateId = ? ORDER BY `order`').all(tpl.id);

    for (const ph of phases) {
      const phResult = db.prepare(
        'INSERT INTO phases (projectId, name, `order`, type) VALUES (?, ?, ?, ?)'
      ).run(projectId, ph.name, ph.order, ph.type);

      const tasks = db.prepare('SELECT * FROM template_tasks WHERE templatePhaseId = ?').all(ph.id);
      for (const t of tasks) {
        db.prepare(
          'INSERT INTO tasks (projectId, phaseId, name, description, taskType, priority, estimatedHours) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(projectId, phResult.lastInsertRowid, t.name, t.description, t.taskType, t.priority, t.estimatedHours);
      }
    }

    // 重算进度和健康度
    const { recalcProject } = require('../services/projectService');
    recalcProject(projectId);

    const { logActivity } = require('../services/projectService');
    logActivity(projectId, 'project_created', `从模板"${tpl.name}"创建项目"${projectName}"`);

    res.json({ code: 0, data: { id: projectId, name: projectName }, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

// DELETE /api/templates/:id
router.delete('/:id', requireAdmin(), (req, res) => {
  try {
    db.prepare('DELETE FROM template_tasks WHERE templatePhaseId IN (SELECT id FROM template_phases WHERE templateId = ?)').run(req.params.id);
    db.prepare('DELETE FROM template_phases WHERE templateId = ?').run(req.params.id);
    db.prepare('DELETE FROM templates WHERE id = ?').run(req.params.id);
    res.json({ code: 0, message: 'success' });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
