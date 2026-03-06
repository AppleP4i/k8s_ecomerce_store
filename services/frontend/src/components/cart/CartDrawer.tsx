import { useCart } from '@/hooks/useCart';
import { useNavigate } from 'react-router-dom';
import CartItemComponent from './CartItem';
import CartSummary from './CartSummary';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items } = useCart();
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div className="flex w-full max-w-md flex-col bg-white shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Shopping Cart</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">
            &times;
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6">
          {items.length === 0 ? (
            <p className="py-12 text-center text-gray-500">Your cart is empty</p>
          ) : (
            items.map(item => <CartItemComponent key={item.product.id} item={item} />)
          )}
        </div>
        {items.length > 0 && (
          <div className="border-t p-6 space-y-4">
            <CartSummary />
            <button
              onClick={() => { onClose(); navigate('/checkout'); }}
              className="w-full rounded-lg bg-blue-600 py-3 font-medium text-white hover:bg-blue-700"
            >
              Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
