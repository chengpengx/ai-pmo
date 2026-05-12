import client from './client';

export interface TrendData {
  projectId: number;
  metricsSeries: Array<{
    name: string; category: string; unit: string; target: number;
    data: Array<{ date: string; value: number }>;
  }>;
  categorySummary: Record<string, {
    metrics: Array<{ name: string; latest: number; target: number; metPercent: number }>;
    avgTargetMet: number;
  }>;
  monthlyActivities: Array<{ month: string; count: number; tasksCompleted: number; risksIdentified: number; statusChanges: number }>;
  totalMetrics: number;
}

export function getTrendData(projectId: number) {
  return client.get<never, TrendData>(`/trends/${projectId}`);
}
