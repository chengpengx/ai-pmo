import client from './client';

export interface Phase {
  id: number;
  projectId: number;
  name: string;
  description: string;
  status: string;
  order: number;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}

export function getPhases(projectId: string) {
  return client.get<never, Phase[]>(`/projects/${projectId}/phases`);
}

export function createPhase(projectId: string, data: Partial<Phase>) {
  return client.post<never, Phase>(`/projects/${projectId}/phases`, data);
}

export function updatePhase(projectId: string, phaseId: string, data: Partial<Phase>) {
  return client.put<never, Phase>(`/projects/${projectId}/phases/${phaseId}`, data);
}

export function deletePhase(projectId: string, phaseId: string) {
  return client.delete<never, void>(`/projects/${projectId}/phases/${phaseId}`);
}
