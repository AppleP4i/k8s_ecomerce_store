import { usePayments } from '@/hooks/usePayments';
import PaymentTable from '@/components/payment/PaymentTable';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';
import EmptyState from '@/components/ui/EmptyState';

export default function PaymentListPage() {
  const { data: payments, isLoading, error } = usePayments();

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
      <div className="mt-6">
        {isLoading && <LoadingSpinner />}
        {error && <ErrorAlert message="Failed to load payments" />}
        {payments && payments.length === 0 && <EmptyState title="No payments" message="No payments have been processed yet." />}
        {payments && payments.length > 0 && <PaymentTable payments={payments} />}
      </div>
    </div>
  );
}
