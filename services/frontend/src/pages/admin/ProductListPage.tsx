import { Link } from 'react-router-dom';
import { useProducts, useDeleteProduct } from '@/hooks/useProducts';
import ProductTable from '@/components/product/ProductTable';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';
import EmptyState from '@/components/ui/EmptyState';

export default function ProductListPage() {
  const { data: products, isLoading, error } = useProducts();
  const deleteProduct = useDeleteProduct();

  const handleDelete = (id: string) => {
    if (confirm('Delete this product?')) {
      deleteProduct.mutate(id);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <Link
          to="/admin/products/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Add Product
        </Link>
      </div>
      <div className="mt-6">
        {isLoading && <LoadingSpinner />}
        {error && <ErrorAlert message="Failed to load products" />}
        {products && products.length === 0 && <EmptyState title="No products" message="Create your first product." />}
        {products && products.length > 0 && <ProductTable products={products} onDelete={handleDelete} />}
      </div>
    </div>
  );
}
