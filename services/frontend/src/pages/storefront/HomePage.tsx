import { useState } from 'react';
import { useProducts } from '@/hooks/useProducts';
import ProductGrid from '@/components/product/ProductGrid';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';
import EmptyState from '@/components/ui/EmptyState';

const categories = ['All', 'Electronics', 'Books', 'Clothing', 'Home', 'Sports'];

export default function HomePage() {
  const [category, setCategory] = useState<string>('All');
  const { data: products, isLoading, error } = useProducts(category === 'All' ? undefined : category);

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">Products</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              category === cat
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {isLoading && <LoadingSpinner />}
        {error && <ErrorAlert message="Failed to load products" />}
        {products && products.length === 0 && <EmptyState title="No products" message="No products found in this category." />}
        {products && products.length > 0 && <ProductGrid products={products} />}
      </div>
    </div>
  );
}
