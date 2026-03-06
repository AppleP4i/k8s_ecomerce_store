import Badge from '@/components/ui/Badge';

const statusColors: Record<string, string> = {
  PENDING: 'yellow',
  COMPLETED: 'green',
  FAILED: 'red',
};

export default function PaymentStatusBadge({ status }: { status: string }) {
  return <Badge color={statusColors[status] ?? 'gray'}>{status}</Badge>;
}
