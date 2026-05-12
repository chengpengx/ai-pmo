import client from './client';
import type { Badcase, BadcaseStats } from '../types';

export function getBadcases(projectId: string, params?: Record<string, string>) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return client.get<never, Badcase[]>(`/projects/${projectId}/badcases${query}`);
}

export function getBadcaseStats(projectId: string) {
  return client.get<never, BadcaseStats>(`/projects/${projectId}/badcases/stats`);
}

export function createBadcase(projectId: string, data: Partial<Badcase>) {
  return client.post<never, Badcase>(`/projects/${projectId}/badcases`, data);
}

export function updateBadcase(projectId: string, id: string, data: Partial<Badcase>) {
  return client.put<never, Badcase>(`/projects/${projectId}/badcases/${id}`, data);
}

export function deleteBadcase(projectId: string, id: string) {
  return client.delete<never, void>(`/projects/${projectId}/badcases/${id}`);
}