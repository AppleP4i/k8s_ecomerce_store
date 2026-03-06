import { useParams, Link } from 'react-router-dom';
import { useOrder } from '@/hooks/useOrders';
import { usePayments } from '@/hooks/usePayments';
import { formatCurrency, formatDate } from '@/utils/format';
import OrderStatusBadge from '@/components/order/OrderStatusBadge';
import PaymentStatusBadge from '@/components/payment/PaymentStatusBadge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, error } = useOrder(id!);
  const { data: payments } = usePayments(id);

  if (isLoading) return <LoadingSpinner />;
  if (error || !order) return <ErrorAlert message="Failed to load order" />;

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/orders" className="text-sm text-blue-600 hover:underline">&larr; Back to orders</Link>
      <div className="mt-6 rounded-lg border bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Order #{order.id.slice(0, 8)}</h1>
            <p className="text-sm text-gray-500">{formatDate(order.createdAt)}</p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <div className="mt-6">
          <h2 className="font-semibold text-gray-900">Items</h2>
          <div className="mt-2 divide-y">
            {order.items.map(item => (
              <div key={item.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-sm text-gray-500">Qty: {item.quantity} x {formatCurrency(Number(item.unitPrice))}</p>
                </div>
                <p className="font-medium">{formatCurrency(Number(item.unitPrice) * item.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between border-t pt-4 text-lg font-bold">
            <span>Total</span>
            <span>{formatCurrency(Number(order.totalAmount))}</span>
          </div>
        </div>

        {payments && payments.length > 0 && (
          <div className="mt-6 border-t pt-6">
            <h2 className="font-semibold text-gray-900">Payment</h2>
            {payments.map(payment => (
              <div key={payment.id} className="mt-2 flex items-center justify-between rounded-lg bg-gray-50 p-3">
                <div>
                  <p className="text-sm text-gray-600">{formatCurrency(Number(payment.amount))}</p>
                  <p className="text-xs text-gray-400">{formatDate(payment.createdAt)}</p>
                </div>
                <PaymentStatusBadge status={payment.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
