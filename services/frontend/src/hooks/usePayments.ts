import { useQuery } from '@tanstack/react-query';
import { getPayments } from '@/api/payments';

export function usePayments(orderId?: string) {
  return useQuery({
    queryKey: ['payments', orderId],
    queryFn: () => getPayments(orderId),
  });
}
