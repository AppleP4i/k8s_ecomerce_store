import { useCart } from '@/hooks/useCart';
import { formatCurrency } from '@/utils/format';

export default function CartSummary() {
  const { totalItems, totalPrice } = useCart();

  return (
    <div className="rounded-lg border bg-gray-50 p-4">
      <div className="flex justify-between text-sm text-gray-600">
        <span>Items</span>
        <span>{totalItems}</span>
      </div>
      <div className="mt-2 flex justify-between border-t pt-2 text-lg font-bold">
        <span>Total</span>
        <span>{formatCurrency(totalPrice)}</span>
      </div>
    </div>
  );
}
