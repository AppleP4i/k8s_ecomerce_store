import type { Payment } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';
import PaymentStatusBadge from './PaymentStatusBadge';

export default function PaymentTable({ payments }: { payments: Payment[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Payment ID</th>
            <th className="px-4 py-3">Order ID</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {payments.map(p => (
            <tr key={p.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-mono text-xs">{p.id.slice(0, 8)}</td>
              <td className="px-4 py-3 font-mono text-xs">{p.orderId.slice(0, 8)}</td>
              <td className="px-4 py-3">{formatCurrency(Number(p.amount))}</td>
              <td className="px-4 py-3"><PaymentStatusBadge status={p.status} /></td>
              <td className="px-4 py-3 text-gray-500">{formatDate(p.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
