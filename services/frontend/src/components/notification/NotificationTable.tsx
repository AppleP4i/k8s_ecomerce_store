import type { Notification } from '@/types';
import { formatDate } from '@/utils/format';
import Badge from '@/components/ui/Badge';

const eventColors: Record<string, string> = {
  'order.created': 'blue',
  'payment.completed': 'green',
  'payment.failed': 'red',
};

export default function NotificationTable({ notifications }: { notifications: Notification[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Event</th>
            <th className="px-4 py-3">Message</th>
            <th className="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {notifications.map(n => (
            <tr key={n.id} className="hover:bg-gray-50">
              <td className="px-4 py-3">
                <Badge color={eventColors[n.eventType] ?? 'gray'}>{n.eventType}</Badge>
              </td>
              <td className="px-4 py-3 text-gray-700">{n.message}</td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(n.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
