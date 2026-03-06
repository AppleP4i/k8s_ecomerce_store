import { Link } from 'react-router-dom';
import type { Order } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';
import OrderStatusBadge from './OrderStatusBadge';

export default function OrderTable({ orders }: { orders: Order[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Order ID</th>
            <th className="px-4 py-3">Items</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {orders.map(o => (
            <tr key={o.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
              <td className="px-4 py-3">{o.items.length}</td>
              <td className="px-4 py-3">{formatCurrency(Number(o.totalAmount))}</td>
              <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
              <td className="px-4 py-3 text-gray-500">{formatDate(o.createdAt)}</td>
              <td className="px-4 py-3">
                <Link to={`/admin/orders/${o.id}`} className="text-blue-600 hover:underline">View</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
