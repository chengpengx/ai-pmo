import client from './client';
import type { Task } from '../types';

/** 获取任务列表 */
export function getTasks(projectId: string) {
  return client.get<never, Task[]>(`/projects/${projectId}/tasks`);
}

/** 创建任务 */
export function createTask(projectId: string, data: Partial<Task>) {
  return client.post<never, Task>(`/projects/${projectId}/tasks`, data);
}

/** 更新任务 */
export function updateTask(projectId: string, taskId: string, data: Partial<Task>) {
  return client.put<never, Task>(`/projects/${projectId}/tasks/${taskId}`, data);
}

/** 删除任务 */
export function deleteTask(projectId: string, taskId: string) {
  return client.delete<never, void>(`/projects/${projectId}/tasks/${taskId}`);
}
