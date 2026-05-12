const db = require('../db');

/**
 * Get all alerts: overdue tasks, high risks, budget overruns
 * Returns format matching frontend Alert type:
 * { id, projectId, projectName, type, severity, message, createdAt }
 */
function getAlerts() {
  const alerts = [];
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  // Overdue tasks
  const overdueTasks = db.prepare(`
    SELECT t.*, p.name AS projectName FROM tasks t
    JOIN projects p ON t.projectId = p.id
    WHERE t.dueDate < date('now','localtime')
      AND t.status NOT IN ('done','blocked')
    ORDER BY t.dueDate ASC
  `).all();
  for (const t of overdueTasks) {
    alerts.push({
      id: `overdue_${t.id}`,
      projectId: t.projectId,
      projectName: t.projectName,
      type: '任务逾期',
      severity: 'high',
      message: `项目「${t.projectName}」的任务「${t.name}」已于 ${t.dueDate} 逾期`,
      createdAt: now,
    });
  }

  // High probability + high impact risks
  const highRisks = db.prepare(`
    SELECT r.*, p.name AS projectName FROM risks r
    JOIN projects p ON r.projectId = p.id
    WHERE r.probability = 'high' AND r.impact = 'high'
      AND r.status NOT IN ('resolved','closed')
  `).all();
  for (const r of highRisks) {
    alerts.push({
      id: `risk_${r.id}`,
      projectId: r.projectId,
      projectName: r.projectName,
      type: '高风险',
      severity: 'high',
      message: `项目「${r.projectName}」存在高风险: ${r.title}`,
      createdAt: now,
    });
  }

  // Budget overruns
  const overBudget = db.prepare(`
    SELECT * FROM projects WHERE budget > 0 AND spent > budget AND status NOT IN ('completed')
  `).all();
  for (const p of overBudget) {
    alerts.push({
      id: `budget_${p.id}`,
      projectId: p.id,
      projectName: p.name,
      type: '预算超支',
      severity: 'medium',
      message: `项目「${p.name}」已花费 ¥${p.spent.toLocaleString()}，超出预算 ¥${p.budget.toLocaleString()}`,
      createdAt: now,
    });
  }

  // Low health projects
  const lowHealth = db.prepare(`
    SELECT * FROM projects WHERE healthScore < 50 AND status = 'active'
  `).all();
  for (const p of lowHealth) {
    alerts.push({
      id: `health_${p.id}`,
      projectId: p.id,
      projectName: p.name,
      type: '健康度低',
      severity: 'medium',
      message: `项目「${p.name}」健康度仅 ${p.healthScore}分`,
      createdAt: now,
    });
  }

  // Overloaded resources
  const overloaded = db.prepare(`
    SELECT r.*, p.name AS projectName FROM resources r
    JOIN projects p ON r.projectId = p.id
    WHERE r.status = 'overloaded'
  `).all();
  for (const r of overloaded) {
    alerts.push({
      id: `resource_${r.id}`,
      projectId: r.projectId,
      projectName: r.projectName,
      type: '资源过载',
      severity: 'low',
      message: `项目「${r.projectName}」的资源「${r.name}」已过载 (已用${r.used}/${r.allocated}${r.unit})`,
      createdAt: now,
    });
  }

  return alerts.sort((a, b) => {
    const sev = { high: 0, medium: 1, low: 2 };
    return sev[a.severity] - sev[b.severity];
  });
}

module.exports = { getAlerts };
