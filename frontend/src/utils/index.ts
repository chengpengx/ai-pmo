import type {
  ProjectStatus,
  Priority,
  TaskStatus,
  RiskProbability,
  RiskImpact,
  ResourceType,
  AIType,
} from '../types';

/** 项目状态 → Tag 颜色 */
export function getStatusColor(status: ProjectStatus): string {
  const map: Record<ProjectStatus, string> = {
    draft: 'default',
    active: 'processing',
    paused: 'warning',
    completed: 'success',
  };
  return map[status] || 'default';
}

/** 优先级 → Tag 颜色 */
export function getPriorityColor(priority: Priority): string {
  const map: Record<Priority, string> = {
    high: 'red',
    medium: 'orange',
    low: 'blue',
  };
  return map[priority] || 'default';
}

/** 任务状态 → Tag 颜色 */
export function getTaskStatusColor(status: TaskStatus): string {
  const map: Record<TaskStatus, string> = {
    todo: 'default',
    in_progress: 'processing',
    review: 'warning',
    done: 'success',
    blocked: 'error',
  };
  return map[status] || 'default';
}

/** 风险概率 → 颜色 */
export function getRiskProbabilityColor(p: RiskProbability): string {
  return p === 'high' ? 'red' : p === 'medium' ? 'orange' : 'green';
}

/** 风险影响 → 颜色 */
export function getRiskImpactColor(i: RiskImpact): string {
  return i === 'high' ? 'red' : i === 'medium' ? 'orange' : 'green';
}

/** 资源类型 → Tag 颜色 */
export function getResourceTypeColor(type: ResourceType): string {
  const map: Record<ResourceType, string> = {
    gpu: 'purple',
    cpu: 'blue',
    storage: 'cyan',
    human: 'green',
    api_quota: 'orange',
    data: 'geekblue',
    budget: 'gold',
  };
  return map[type] || 'default';
}

/** AI类型 → Tag 颜色 */
export function getAITypeColor(type: AIType): string {
  const map: Record<AIType, string> = {
    classification: 'blue',
    generation: 'purple',
    embedding: 'cyan',
    agent: 'green',
    multimodal: 'orange',
    other: 'default',
  };
  return map[type] || 'default';
}

/** 健康度 → 颜色 */
export function getHealthColor(score: number): string {
  if (score > 80) return '#52c41a';
  if (score >= 60) return '#faad14';
  return '#ff4d4f';
}

/** 格式化金额 */
export function formatMoney(value: number): string {
  if (value >= 10000) {
    return `¥${(value / 10000).toFixed(1)}万`;
  }
  return `¥${value.toLocaleString()}`;
}

/** 格式化百分比 */
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

/** 格式化日期 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  return dateStr.slice(0, 10);
}

/** 计算资源利用率 */
export function getUtilization(used: number, allocated: number): number {
  if (allocated === 0) return 0;
  return Math.round((used / allocated) * 100);
}

/** 格式化工时 */
export function formatHours(hours: number): string {
  return `${hours}h`;
}
