import { Link } from 'react-router-dom';
import { useOrders } from '@/hooks/useOrders';
import { formatCurrency, formatDate } from '@/utils/format';
import OrderStatusBadge from '@/components/order/OrderStatusBadge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';
import EmptyState from '@/components/ui/EmptyState';

export default function OrdersPage() {
  const { data: orders, isLoading, error } = useOrders();

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message="Failed to load orders" />;
  if (!orders || orders.length === 0) return <EmptyState title="No orders" message="You haven't placed any orders yet." />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
      <div className="mt-6 space-y-4">
        {orders.map(order => (
          <Link
            key={order.id}
            to={`/orders/${order.id}`}
            className="block rounded-lg border bg-white p-4 shadow-sm transition hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Order #{order.id.slice(0, 8)}</p>
                <p className="text-sm text-gray-400">{formatDate(order.createdAt)}</p>
              </div>
              <div className="text-right">
                <p className="font-bold">{formatCurrency(Number(order.totalAmount))}</p>
                <OrderStatusBadge status={order.status} />
              </div>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              {order.items.length} item{order.items.length !== 1 ? 's' : ''}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
