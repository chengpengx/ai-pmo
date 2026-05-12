import client from './client';
import type { Defect, DefectStats } from '../types';

export function getDefects(projectId: string, params?: Record<string, string>) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return client.get<never, Defect[]>(`/projects/${projectId}/defects${query}`);
}

export function getDefectStats(projectId: string) {
  return client.get<never, DefectStats>(`/projects/${projectId}/defects/stats`);
}

export function getDefectTransitions(projectId: string) {
  return client.get<never, { transitions: Record<string, string[]>; steps: string[] }>(`/projects/${projectId}/defects/transitions`);
}

export function createDefect(projectId: string, data: Partial<Defect>) {
  return client.post<never, Defect>(`/projects/${projectId}/defects`, data);
}

export function updateDefect(projectId: string, id: string, data: Partial<Defect>) {
  return client.put<never, Defect>(`/projects/${projectId}/defects/${id}`, data);
}

export function deleteDefect(projectId: string, id: string) {
  return client.delete<never, void>(`/projects/${projectId}/defects/${id}`);
}

export function transitionDefect(projectId: string, id: string, data: { toStatus: string; comment?: string; operator?: string }) {
  return client.put<never, { defect: Defect; log: any }>(`/projects/${projectId}/defects/${id}/transition`, data);
}

export function getDefectLogs(projectId: string, id: string) {
  return client.get<never, any[]>(`/projects/${projectId}/defects/${id}/logs`);
}
