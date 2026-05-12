import client from './client';
import type { Project, Phase, ProjectStats } from '../types';

/** 获取项目列表 */
export function getProjects() {
  return client.get<never, Project[]>('/projects');
}

/** 获取项目详情（含阶段、统计） */
export function getProject(id: string) {
  return client.get<never, Project & { phases: Phase[]; stats: ProjectStats }>(`/projects/${id}`);
}

/** 创建项目 */
export function createProject(data: Partial<Project>) {
  return client.post<never, Project>('/projects', data);
}

/** 更新项目 */
export function updateProject(id: string, data: Partial<Project>) {
  return client.put<never, Project>(`/projects/${id}`, data);
}

/** 删除项目 */
export function deleteProject(id: string) {
  return client.delete<never, void>(`/projects/${id}`);
}

/** 获取项目健康度 */
export function getProjectHealth(id: string) {
  return client.get<never, { score: number; details: string }>(`/projects/${id}/health`);
}

/** 获取项目阶段 */
export function getPhases(projectId: string) {
  return client.get<never, Phase[]>(`/projects/${projectId}/phases`);
}
