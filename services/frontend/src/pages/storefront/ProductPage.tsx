import { useParams, Link } from 'react-router-dom';
import { useState } from 'react';
import { useProduct } from '@/hooks/useProducts';
import { useCart } from '@/hooks/useCart';
import { formatCurrency } from '@/utils/format';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';
import Badge from '@/components/ui/Badge';

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { data: product, isLoading, error } = useProduct(id!);
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (isLoading) return <LoadingSpinner />;
  if (error || !product) return <ErrorAlert message="Failed to load product" />;

  const handleAdd = () => {
    addItem(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div>
      <Link to="/" className="text-sm text-blue-600 hover:underline">&larr; Back to products</Link>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="flex h-80 items-center justify-center rounded-lg bg-gray-100 text-6xl text-gray-300">
          {product.category === 'Electronics' ? '🔌' : product.category === 'Books' ? '📚' : '📦'}
        </div>
        <div>
          <Badge color="blue">{product.category}</Badge>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">{product.productName}</h1>
          <p className="mt-4 text-gray-600">{product.description || 'No description available.'}</p>
          <p className="mt-4 text-3xl font-bold text-blue-600">{formatCurrency(Number(product.price))}</p>
          <p className="mt-1 text-sm text-gray-500">{product.stock} in stock</p>
          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center rounded-lg border">
              <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-3 py-2 text-gray-600 hover:bg-gray-100">-</button>
              <span className="px-4 py-2">{qty}</span>
              <button onClick={() => setQty(q => q + 1)} className="px-3 py-2 text-gray-600 hover:bg-gray-100">+</button>
            </div>
            <button
              onClick={handleAdd}
              disabled={product.stock === 0}
              className="rounded-lg bg-blue-600 px-8 py-2 font-medium text-white hover:bg-blue-700 disabled:bg-gray-300"
            >
              {added ? 'Added!' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
