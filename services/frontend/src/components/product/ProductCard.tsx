import { Link } from 'react-router-dom';
import type { Product } from '@/types';
import { formatCurrency } from '@/utils/format';
import { useCart } from '@/hooks/useCart';

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();

  return (
    <div className="flex flex-col rounded-lg border bg-white shadow-sm transition hover:shadow-md">
      <div className="flex h-48 items-center justify-center bg-gray-100 text-4xl text-gray-300">
        {product.category === 'Electronics' ? '🔌' : product.category === 'Books' ? '📚' : '📦'}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/products/${product.id}`} className="font-semibold text-gray-900 hover:text-blue-600">
          {product.productName}
        </Link>
        <p className="mt-1 text-sm text-gray-500">{product.category}</p>
        <p className="mt-1 text-sm text-gray-600 line-clamp-2">{product.description}</p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="text-lg font-bold text-blue-600">{formatCurrency(Number(product.price))}</span>
          <span className="text-xs text-gray-400">{product.stock} in stock</span>
        </div>
        <button
          onClick={() => addItem(product)}
          disabled={product.stock === 0}
          className="mt-3 w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-gray-300"
        >
          {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
