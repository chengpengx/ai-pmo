import client from './client';
import type { Dataset, DatasetStats } from '../types';

export function getDatasets(projectId: string, params?: Record<string, string>) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return client.get<never, Dataset[]>(`/projects/${projectId}/datasets${query}`);
}

export function getDatasetStats(projectId: string) {
  return client.get<never, DatasetStats>(`/projects/${projectId}/datasets/stats`);
}

export function createDataset(projectId: string, data: Partial<Dataset>) {
  return client.post<never, Dataset>(`/projects/${projectId}/datasets`, data);
}

export function updateDataset(projectId: string, id: string, data: Partial<Dataset>) {
  return client.put<never, Dataset>(`/projects/${projectId}/datasets/${id}`, data);
}

export function deleteDataset(projectId: string, id: string) {
  return client.delete<never, void>(`/projects/${projectId}/datasets/${id}`);
}