import { Link } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { useState } from 'react';
import CartDrawer from '@/components/cart/CartDrawer';

export default function Navbar() {
  const { totalItems } = useCart();
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <>
      <nav className="sticky top-0 z-40 border-b bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link to="/" className="text-xl font-bold text-blue-600">
            K8s Store
          </Link>
          <div className="flex items-center gap-6">
            <Link to="/" className="text-sm font-medium text-gray-700 hover:text-blue-600">
              Products
            </Link>
            <Link to="/orders" className="text-sm font-medium text-gray-700 hover:text-blue-600">
              My Orders
            </Link>
            <Link to="/admin" className="text-sm font-medium text-gray-700 hover:text-blue-600">
              Admin
            </Link>
            <button
              onClick={() => setCartOpen(true)}
              className="relative rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Cart
              {totalItems > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
