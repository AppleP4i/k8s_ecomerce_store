import apiClient from './client';
import type { Notification } from '@/types';

export async function getNotifications(): Promise<Notification[]> {
  const { data } = await apiClient.get<Notification[]>('/notifications');
  return data;
}
