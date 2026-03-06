import { useOrders } from '@/hooks/useOrders';
import OrderTable from '@/components/order/OrderTable';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';
import EmptyState from '@/components/ui/EmptyState';

export default function OrderListPage() {
  const { data: orders, isLoading, error } = useOrders();

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
      <div className="mt-6">
        {isLoading && <LoadingSpinner />}
        {error && <ErrorAlert message="Failed to load orders" />}
        {orders && orders.length === 0 && <EmptyState title="No orders" message="No orders have been placed yet." />}
        {orders && orders.length > 0 && <OrderTable orders={orders} />}
      </div>
    </div>
  );
}
