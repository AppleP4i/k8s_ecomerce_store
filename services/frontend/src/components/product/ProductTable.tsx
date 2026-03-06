import { Link } from 'react-router-dom';
import type { Product } from '@/types';
import { formatCurrency } from '@/utils/format';

interface ProductTableProps {
  products: Product[];
  onDelete: (id: string) => void;
}

export default function ProductTable({ products, onDelete }: ProductTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Stock</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {products.map(p => (
            <tr key={p.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-900">{p.productName}</td>
              <td className="px-4 py-3 text-gray-600">{p.category}</td>
              <td className="px-4 py-3">{formatCurrency(Number(p.price))}</td>
              <td className="px-4 py-3">{p.stock}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Link to={`/admin/products/${p.id}/edit`} className="text-blue-600 hover:underline">Edit</Link>
                  <button onClick={() => onDelete(p.id)} className="text-red-600 hover:underline">Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
