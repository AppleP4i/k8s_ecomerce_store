import Badge from '@/components/ui/Badge';

const statusColors: Record<string, string> = {
  PENDING: 'yellow',
  PAID: 'green',
  CANCELLED: 'red',
};

export default function OrderStatusBadge({ status }: { status: string }) {
  return <Badge color={statusColors[status] ?? 'gray'}>{status}</Badge>;
}
