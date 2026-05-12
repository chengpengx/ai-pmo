import client from './client';
import type { DashboardStats, Alert, TimelineEvent, GanttData, ProjectComparison, WorkloadMatrixData } from '../types';

/** 获取仪表盘统计数据 */
export function getDashboardStats() {
  return client.get<never, DashboardStats>('/dashboard/stats');
}

/** 获取预警列表 */
export function getDashboardAlerts() {
  return client.get<never, Alert[]>('/dashboard/alerts');
}

/** 获取最近活动时间线 */
export function getDashboardTimeline() {
  return client.get<never, TimelineEvent[]>('/dashboard/timeline');
}

/** 获取甘特图数据 */
export function getGanttData() {
  return client.get<never, GanttData[]>('/dashboard/gantt');
}

/** 获取项目对比数据 */
export function getProjectComparison() {
  return client.get<never, ProjectComparison[]>('/dashboard/comparison');
}

/** 获取人力负荷矩阵数据 */
export function getWorkloadMatrix() {
  return client.get<never, WorkloadMatrixData>('/dashboard/workload-matrix');
}
