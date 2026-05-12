const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/roadmap — 获取所有项目的里程碑数据（含依赖关系解析）
router.get('/', (req, res) => {
  try {
    // 1. 查询所有项目
    const projects = db.prepare(`
      SELECT id, name, status FROM projects ORDER BY id
    `).all();

    if (!projects.length) {
      return res.json({ code: 0, data: { projects: [] } });
    }

    // 2. 查询所有里程碑
    const projectIds = projects.map((p) => p.id);
    const placeholders = projectIds.map(() => '?').join(',');
    const milestones = db.prepare(`
      SELECT * FROM milestones WHERE projectId IN (${placeholders}) ORDER BY plannedDate, id
    `).all(...projectIds);

    // 3. 构建 id → milestone name 映射（用于解析依赖名称）
    const milestoneNameMap = {};
    for (const m of milestones) {
      milestoneNameMap[m.id] = m.name;
    }

    // 4. 按项目分组，解析依赖
    const milestonesByProject = {};
    for (const m of milestones) {
      if (!milestonesByProject[m.projectId]) {
        milestonesByProject[m.projectId] = [];
      }
      // 解析依赖：dependencies 字段为逗号分隔的里程碑 id
      let parsedDeps = [];
      if (m.dependencies && m.dependencies.trim()) {
        parsedDeps = m.dependencies.split(',').map((dep) => {
          const depId = parseInt(dep.trim(), 10);
          if (!isNaN(depId) && milestoneNameMap[depId]) {
            return { id: depId, name: milestoneNameMap[depId] };
          }
          return null;
        }).filter(Boolean);
      }

      milestonesByProject[m.projectId].push({
        id: m.id,
        name: m.name,
        type: m.type,
        status: m.status,
        plannedDate: m.plannedDate,
        actualDate: m.actualDate,
        progress: m.progress || 0,
        owner: m.owner,
        deliverables: m.deliverables,
        dependencies: parsedDeps,
      });
    }

    // 5. 组装返回数据
    const result = projects.map((p) => ({
      id: p.id,
      name: p.name,
      status: p.status,
      milestones: milestonesByProject[p.id] || [],
    }));

    res.json({ code: 0, data: { projects: result } });
  } catch (err) {
    res.json({ code: 1, message: err.message });
  }
});

module.exports = router;
