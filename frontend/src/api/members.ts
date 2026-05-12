import client from './client';
import type { Member } from '../types';

export function getMembers(projectId: string) {
  return client.get<never, Member[]>(`/projects/${projectId}/members`);
}

export function createMember(projectId: string, data: Partial<Member>) {
  return client.post<never, Member>(`/projects/${projectId}/members`, data);
}

export function updateMember(projectId: string, memberId: string, data: Partial<Member>) {
  return client.put<never, Member>(`/projects/${projectId}/members/${memberId}`, data);
}

export function deleteMember(projectId: string, memberId: string) {
  return client.delete<never, void>(`/projects/${projectId}/members/${memberId}`);
}
