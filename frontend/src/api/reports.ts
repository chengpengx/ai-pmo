import client from './client';
import type { WeeklyReport, Project } from '../types';

/** 获取周报 */
export function getWeeklyReport() {
  return client.get<never, WeeklyReport>('/reports/weekly');
}

/** 获取项目报表 */
export function getProjectReport(projectId: string) {
  return client.get<never, Project & { weeklyProgress: Array<{ week: string; progress: number }> }>(`/reports/project/${projectId}`);
}
