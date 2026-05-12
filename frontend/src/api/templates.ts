import client from './client';

export interface Template {
  id: number;
  name: string;
  description: string;
  aiType: string;
  phaseCount: number;
  taskCount: number;
  createdAt: string;
}

export interface TemplateDetail extends Template {
  phases: Array<{
    id: number;
    name: string;
    order: number;
    type: string;
    tasks: Array<{
      id: number;
      name: string;
      description: string;
      taskType: string;
      priority: string;
      estimatedHours: number;
    }>;
  }>;
}

/** 获取模板列表 */
export function getTemplates() {
  return client.get<never, Template[]>('/templates');
}

/** 获取模板详情 */
export function getTemplateDetail(id: number) {
  return client.get<never, TemplateDetail>(`/templates/${id}`);
}

/** 从项目创建模板 */
export function createFromProject(projectId: number, data: { name?: string; description?: string }) {
  return client.post<never, { id: number; name: string }>(`/templates/from-project/${projectId}`, data);
}

/** 从模板创建项目 */
export function applyTemplate(templateId: number, data: { name?: string; description?: string; startDate?: string; endDate?: string; budget?: number }) {
  return client.post<never, { id: number; name: string }>(`/templates/${templateId}/apply`, data);
}

/** 删除模板 */
export function deleteTemplate(id: number) {
  return client.delete<never, void>(`/templates/${id}`);
}
