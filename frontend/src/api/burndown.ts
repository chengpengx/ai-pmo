import client from './client';

export interface BurndownData {
  totalHours: number;
  doneHours: number;
  remainingHours: number;
  totalDays: number;
  idealBurndown: { date: string; hours: number }[];
  actualBurndown: { date: string; hours: number }[];
  taskDistribution: { status: string; count: number; hours: number }[];
  summary: { totalTasks: number; completedTasks: number; blockedTasks: number; inProgressTasks: number };
}

export function getBurndownData(projectId: number) {
  return client.get<never, BurndownData>(`/burndown/${projectId}`);
}
