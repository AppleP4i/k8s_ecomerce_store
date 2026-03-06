import { useState, type FormEvent } from 'react';
import type { Product, CreateProductDto } from '@/types';

interface ProductFormProps {
  initialData?: Product;
  onSubmit: (data: CreateProductDto) => void;
  isSubmitting: boolean;
}

export default function ProductForm({ initialData, onSubmit, isSubmitting }: ProductFormProps) {
  const [productName, setProductName] = useState(initialData?.productName ?? '');
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [price, setPrice] = useState(initialData?.price?.toString() ?? '');
  const [stock, setStock] = useState(initialData?.stock?.toString() ?? '');
  const [category, setCategory] = useState(initialData?.category ?? '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({
      productName,
      description: description || undefined,
      price: parseFloat(price),
      stock: parseInt(stock, 10),
      category,
    });
  };

  const inputCls = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">Product Name</label>
        <input value={productName} onChange={e => setProductName(e.target.value)} required className={inputCls} />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Description</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Price ($)</label>
          <input type="number" step="0.01" min="0" value={price} onChange={e => setPrice(e.target.value)} required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Stock</label>
          <input type="number" min="0" value={stock} onChange={e => setStock(e.target.value)} required className={inputCls} />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Category</label>
        <input value={category} onChange={e => setCategory(e.target.value)} required className={inputCls} />
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700 disabled:bg-gray-400"
      >
        {isSubmitting ? 'Saving...' : initialData ? 'Update Product' : 'Create Product'}
      </button>
    </form>
  );
}
