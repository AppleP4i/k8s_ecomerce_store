import { useProducts } from '@/hooks/useProducts';
import { useOrders } from '@/hooks/useOrders';
import { usePayments } from '@/hooks/usePayments';
import { useNotifications } from '@/hooks/useNotifications';
import { formatCurrency } from '@/utils/format';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function DashboardPage() {
  const { data: products, isLoading: lp } = useProducts();
  const { data: orders, isLoading: lo } = useOrders();
  const { data: payments, isLoading: lpay } = usePayments();
  const { data: notifications, isLoading: ln } = useNotifications();

  if (lp || lo || lpay || ln) return <LoadingSpinner />;

  const totalRevenue = orders
    ?.filter(o => o.status === 'PAID')
    .reduce((sum, o) => sum + Number(o.totalAmount), 0) ?? 0;

  const stats = [
    { label: 'Total Products', value: products?.length ?? 0, color: 'bg-blue-500' },
    { label: 'Total Orders', value: orders?.length ?? 0, color: 'bg-green-500' },
    { label: 'Revenue', value: formatCurrency(totalRevenue), color: 'bg-purple-500' },
    { label: 'Payments', value: payments?.length ?? 0, color: 'bg-yellow-500' },
    { label: 'Notifications', value: notifications?.length ?? 0, color: 'bg-pink-500' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map(stat => (
          <div key={stat.label} className="rounded-lg border bg-white p-6 shadow-sm">
            <div className={`inline-block rounded-lg ${stat.color} px-2 py-1 text-xs text-white`}>
              {stat.label}
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-white p-6">
          <h2 className="font-semibold text-gray-900">Recent Orders</h2>
          <div className="mt-4 space-y-3">
            {orders?.slice(0, 5).map(o => (
              <div key={o.id} className="flex items-center justify-between text-sm">
                <span className="font-mono text-gray-600">#{o.id.slice(0, 8)}</span>
                <span className="font-medium">{formatCurrency(Number(o.totalAmount))}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${
                  o.status === 'PAID' ? 'bg-green-100 text-green-800' :
                  o.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>{o.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-white p-6">
          <h2 className="font-semibold text-gray-900">Recent Notifications</h2>
          <div className="mt-4 space-y-3">
            {notifications?.slice(0, 5).map(n => (
              <div key={n.id} className="text-sm">
                <span className="font-medium text-gray-800">{n.eventType}</span>
                <p className="text-gray-500 truncate">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
