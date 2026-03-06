import type { CartItem as CartItemType } from '@/types';
import { formatCurrency } from '@/utils/format';
import { useCart } from '@/hooks/useCart';

export default function CartItem({ item }: { item: CartItemType }) {
  const { updateQuantity, removeItem } = useCart();

  return (
    <div className="flex items-center gap-4 border-b py-4">
      <div className="flex-1">
        <p className="font-medium text-gray-900">{item.product.productName}</p>
        <p className="text-sm text-gray-500">{formatCurrency(Number(item.product.price))} each</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
          className="flex h-8 w-8 items-center justify-center rounded border text-gray-600 hover:bg-gray-100"
        >
          -
        </button>
        <span className="w-8 text-center text-sm">{item.quantity}</span>
        <button
          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
          className="flex h-8 w-8 items-center justify-center rounded border text-gray-600 hover:bg-gray-100"
        >
          +
        </button>
      </div>
      <p className="w-20 text-right font-medium">{formatCurrency(Number(item.product.price) * item.quantity)}</p>
      <button onClick={() => removeItem(item.product.id)} className="text-red-500 hover:text-red-700">
        &times;
      </button>
    </div>
  );
}
