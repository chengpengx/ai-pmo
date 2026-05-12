import client from './client';
import type { Risk, RiskStats as ProjectRiskStats } from '../types';

/** 获取风险列表 */
export function getRisks(projectId: string) {
  return client.get<never, Risk[]>(`/projects/${projectId}/risks`);
}

/** 获取风险统计 */
export function getRiskStats(projectId: string) {
  return client.get<never, ProjectRiskStats>(`/projects/${projectId}/risks/stats`);
}

/** 创建风险 */
export function createRisk(projectId: string, data: Partial<Risk>) {
  return client.post<never, Risk>(`/projects/${projectId}/risks`, data);
}

/** 更新风险 */
export function updateRisk(projectId: string, riskId: string, data: Partial<Risk>) {
  return client.put<never, Risk>(`/projects/${projectId}/risks/${riskId}`, data);
}

/** 标记复查 */
export function reviewRisk(projectId: string, riskId: string) {
  return client.put<never, Risk>(`/projects/${projectId}/risks/${riskId}/review`, {});
}

/** 删除风险 */
export function deleteRisk(projectId: string, riskId: string) {
  return client.delete<never, void>(`/projects/${projectId}/risks/${riskId}`);
}
