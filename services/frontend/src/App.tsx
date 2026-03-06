import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartProvider } from '@/context/CartContext';
import StorefrontLayout from '@/components/layout/StorefrontLayout';
import AdminLayout from '@/components/layout/AdminLayout';

import HomePage from '@/pages/storefront/HomePage';
import ProductPage from '@/pages/storefront/ProductPage';
import CheckoutPage from '@/pages/storefront/CheckoutPage';
import OrdersPage from '@/pages/storefront/OrdersPage';
import OrderDetailPage from '@/pages/storefront/OrderDetailPage';

import DashboardPage from '@/pages/admin/DashboardPage';
import ProductListPage from '@/pages/admin/ProductListPage';
import ProductNewPage from '@/pages/admin/ProductNewPage';
import ProductEditPage from '@/pages/admin/ProductEditPage';
import OrderListPage from '@/pages/admin/OrderListPage';
import AdminOrderDetailPage from '@/pages/admin/AdminOrderDetailPage';
import PaymentListPage from '@/pages/admin/PaymentListPage';
import NotificationListPage from '@/pages/admin/NotificationListPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            {/* Storefront */}
            <Route element={<StorefrontLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products/:id" element={<ProductPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
            </Route>

            {/* Admin */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="products" element={<ProductListPage />} />
              <Route path="products/new" element={<ProductNewPage />} />
              <Route path="products/:id/edit" element={<ProductEditPage />} />
              <Route path="orders" element={<OrderListPage />} />
              <Route path="orders/:id" element={<AdminOrderDetailPage />} />
              <Route path="payments" element={<PaymentListPage />} />
              <Route path="notifications" element={<NotificationListPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </QueryClientProvider>
  );
}
