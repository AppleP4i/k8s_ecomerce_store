import { useNavigate } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { useCreateOrder } from '@/hooks/useOrders';
import CartItemComponent from '@/components/cart/CartItem';
import CartSummary from '@/components/cart/CartSummary';
import EmptyState from '@/components/ui/EmptyState';
import { useState } from 'react';

export default function CheckoutPage() {
  const { items, clearCart } = useCart();
  const createOrder = useCreateOrder();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');

  if (items.length === 0) {
    return <EmptyState title="Cart is empty" message="Add some products before checking out." />;
  }

  const handlePlaceOrder = async () => {
    setErrorMsg('');
    try {
      const order = await createOrder.mutateAsync({
        items: items.map(i => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
      });
      clearCart();
      navigate(`/orders/${order.id}`);
    } catch {
      setErrorMsg('Failed to place order. Please try again.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
      <div className="mt-6 rounded-lg border bg-white p-6">
        {items.map(item => (
          <CartItemComponent key={item.product.id} item={item} />
        ))}
        <div className="mt-6">
          <CartSummary />
        </div>
        {errorMsg && <p className="mt-4 text-sm text-red-600">{errorMsg}</p>}
        <button
          onClick={handlePlaceOrder}
          disabled={createOrder.isPending}
          className="mt-6 w-full rounded-lg bg-blue-600 py-3 font-medium text-white hover:bg-blue-700 disabled:bg-gray-400"
        >
          {createOrder.isPending ? 'Placing Order...' : 'Place Order'}
        </button>
      </div>
    </div>
  );
}
