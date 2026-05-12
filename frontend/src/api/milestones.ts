import client from './client';

export interface Milestone {
  id: number;
  projectId: number;
  name: string;
  description: string;
  type: string;
  status: string;
  plannedDate: string;
  actualDate: string;
  deliverables: string;
  owner: string;
  progress: number;
  dependencies: string;
  createdAt: string;
  updatedAt: string;
}

export function getMilestones(projectId: string) {
  return client.get<never, { list: Milestone[]; stats: Record<string, number> }>(`/projects/${projectId}/milestones`);
}

export function createMilestone(projectId: string, data: Partial<Milestone>) {
  return client.post<never, { id: number }>(`/projects/${projectId}/milestones`, data);
}

export function updateMilestone(projectId: string, milestoneId: string, data: Partial<Milestone>) {
  return client.put<never, void>(`/projects/${projectId}/milestones/${milestoneId}`, data);
}

export function deleteMilestone(projectId: string, milestoneId: string) {
  return client.delete<never, void>(`/projects/${projectId}/milestones/${milestoneId}`);
}
