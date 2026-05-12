import client from './client';
import type { Requirement } from '../types';

export function getRequirements(projectId: string, params?: Record<string, string>) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return client.get<never, Requirement[]>(`/projects/${projectId}/requirements${query}`);
}

export function getRequirementTransitions(projectId: string) {
  return client.get<never, { transitions: Record<string, string[]>; steps: string[] }>(`/projects/${projectId}/requirements/transitions`);
}

export function createRequirement(projectId: string, data: Partial<Requirement>) {
  return client.post<never, Requirement>(`/projects/${projectId}/requirements`, data);
}

export function updateRequirement(projectId: string, id: string, data: Partial<Requirement>) {
  return client.put<never, Requirement>(`/projects/${projectId}/requirements/${id}`, data);
}

export function deleteRequirement(projectId: string, id: string) {
  return client.delete<never, void>(`/projects/${projectId}/requirements/${id}`);
}

export function transitionRequirement(projectId: string, id: string, data: { toStatus: string; comment?: string; operator?: string }) {
  return client.put<never, { requirement: Requirement; log: any }>(`/projects/${projectId}/requirements/${id}/transition`, data);
}

export function getRequirementLogs(projectId: string, id: string) {
  return client.get<never, any[]>(`/projects/${projectId}/requirements/${id}/logs`);
}
