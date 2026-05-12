const db = require('../db');

/**
 * Log an activity
 */
function logActivity(projectId, type, description, user = 'system') {
  db.prepare(
    'INSERT INTO activities (projectId, type, description, user) VALUES (?, ?, ?, ?)'
  ).run(projectId, type, description, user);
}

/**
 * Recalculate project progress based on task completion ratio
 */
function recalcProgress(projectId) {
  const row = db.prepare(`
    SELECT 
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done
    FROM tasks WHERE projectId = ?
  `).get(projectId);

  const progress = row.total > 0 ? Math.round((row.done / row.total) * 100) : 0;

  db.prepare('UPDATE projects SET progress = ?, updatedAt = datetime(\'now\',\'localtime\') WHERE id = ?')
    .run(progress, projectId);

  return progress;
}

/**
 * Calculate project health score (0-100)
 * Factors: progress (40%), risks (30%), budget (30%)
 */
function calcHealthScore(projectId) {
  // Progress factor (0-40 points)
  const proj = db.prepare('SELECT progress, budget, spent FROM projects WHERE id = ?').get(projectId);
  if (!proj) return 100;

  const progressScore = (proj.progress / 100) * 40;

  // Risk factor (0-30 points) - fewer/unresolved risks = higher score
  const risks = db.prepare(`
    SELECT probability, impact, status FROM risks WHERE projectId = ?
  `).all(projectId);

  let riskDeduction = 0;
  for (const r of risks) {
    if (r.status === 'resolved' || r.status === 'closed') continue;
    const probScore = r.probability === 'high' ? 3 : r.probability === 'medium' ? 2 : 1;
    const impScore = r.impact === 'high' ? 3 : r.impact === 'medium' ? 2 : 1;
    riskDeduction += probScore * impScore;
  }
  const riskScore = Math.max(0, 30 - riskDeduction * 1.5);

  // Budget factor (0-30 points)
  let budgetScore = 30;
  if (proj.budget > 0) {
    const ratio = proj.spent / proj.budget;
    if (ratio > 1.0) budgetScore = 5;
    else if (ratio > 0.9) budgetScore = 15;
    else if (ratio > 0.7) budgetScore = 25;
  }

  const healthScore = Math.round(Math.min(100, Math.max(0, progressScore + riskScore + budgetScore)));

  db.prepare('UPDATE projects SET healthScore = ?, updatedAt = datetime(\'now\',\'localtime\') WHERE id = ?')
    .run(healthScore, projectId);

  return healthScore;
}

/**
 * Recalculate both progress and health
 */
function recalcProject(projectId) {
  recalcProgress(projectId);
  return calcHealthScore(projectId);
}

module.exports = { logActivity, recalcProgress, calcHealthScore, recalcProject };
