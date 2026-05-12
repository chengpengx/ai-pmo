import client from './client';
import type { Metric } from '../types';

/** 获取指标列表 */
export function getMetrics(projectId: string) {
  return client.get<never, Metric[]>(`/projects/${projectId}/metrics`);
}

/** 创建指标 */
export function createMetric(projectId: string, data: Partial<Metric>) {
  return client.post<never, Metric>(`/projects/${projectId}/metrics`, data);
}
