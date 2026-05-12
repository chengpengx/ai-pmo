import client from './client';
import type { Requirement } from '../types';

/** 跨项目需求列表 */
export function getAllRequirements(params?: Record<string, string>) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return client.get<never, (Requirement & { projectName: string; projectDepartment: string })[]>(`/requirements${query}`);
}

/** 单条需求详情 */
export function getRequirementById(id: string) {
  return client.get<never, Requirement & { projectName: string; projectDepartment: string }>(`/requirements/${id}`);
}

/** 需求流转历史 */
export function getRequirementLogs(id: string) {
  return client.get<never, any[]>(`/requirements/${id}/logs`);
}
