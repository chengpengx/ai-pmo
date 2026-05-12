import client from './client';
import type { Badcase } from '../types';

export interface BadcaseItem extends Badcase {
  projectName: string;
  projectDepartment: string;
}

/** 跨项目Badcase列表 */
export function getAllBadcases(params?: Record<string, string>) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return client.get<never, BadcaseItem[]>(`/badcases${query}`);
}

/** 创建Badcase */
export function createBadcaseAll(data: Partial<BadcaseItem>) {
  return client.post<never, BadcaseItem>('/badcases', data);
}

/** 更新Badcase */
export function updateBadcaseAll(id: string, data: Partial<BadcaseItem>) {
  return client.put<never, BadcaseItem>(`/badcases/${id}`, data);
}

/** 删除Badcase */
export function deleteBadcaseAll(id: string) {
  return client.delete<never, void>(`/badcases/${id}`);
}

/** 热力图数据 */
export interface HeatmapCell {
  queryCount: number;
  badcaseCount: number;
  adversarialScore: number;
  colorLevel: number; // -1=绿, 0=无数据, 1=有数据, 2=红
}

export interface HeatmapData {
  domains: string[];
  intents: string[];
  matrix: HeatmapCell[][];
}

export function getBadcaseHeatmap(params?: Record<string, string>) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return client.get<never, HeatmapData>(`/badcases/heatmap${query}`);
}
