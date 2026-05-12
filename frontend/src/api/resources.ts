import client from './client';
import type { Resource } from '../types';

/** 获取资源列表 */
export function getResources(projectId: string) {
  return client.get<never, Resource[]>(`/projects/${projectId}/resources`);
}

/** 创建资源 */
export function createResource(projectId: string, data: Partial<Resource>) {
  return client.post<never, Resource>(`/projects/${projectId}/resources`, data);
}

/** 更新资源 */
export function updateResource(projectId: string, resourceId: string, data: Partial<Resource>) {
  return client.put<never, Resource>(`/projects/${projectId}/resources/${resourceId}`, data);
}
