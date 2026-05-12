import client from './client';

export interface RoadmapDependency {
  id: number;
  name: string;
}

export interface RoadmapMilestone {
  id: number;
  name: string;
  type: string;
  status: string;
  plannedDate: string;
  actualDate: string;
  progress: number;
  owner: string;
  deliverables: string;
  dependencies: RoadmapDependency[];
}

export interface RoadmapProject {
  id: number;
  name: string;
  status: string;
  milestones: RoadmapMilestone[];
}

export function getRoadmapData() {
  return client.get<never, { projects: RoadmapProject[] }>('/roadmap');
}
