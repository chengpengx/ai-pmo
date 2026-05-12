import client from './client';

export interface ActivityListParams {
  page?: number;
  pageSize?: number;
  projectId?: number | string;
  type?: string;
  keyword?: string;
}

export interface Activity {
  id: number;
  projectId: number;
  projectName: string;
  type: string;
  description: string;
  user: string;
  createdAt: string;
}

export interface ActivityListResult {
  list: Activity[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ActivityStats {
  today: number;
  thisWeek: number;
  typeStats: Array<{ type: string; count: number }>;
}

/** 获取活动日志列表 */
export function getActivities(params?: ActivityListParams) {
  return client.get<ActivityListParams, ActivityListResult>('/activities', { params });
}

/** 获取活动统计 */
export function getActivityStats() {
  return client.get<never, ActivityStats>('/activities/stats');
}
