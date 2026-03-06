import apiClient from './client';
import type { Payment } from '@/types';

export async function getPayments(orderId?: string): Promise<Payment[]> {
  const params = orderId ? { orderId } : undefined;
  const { data } = await apiClient.get<Payment[]>('/payments', { params });
  return data;
}
