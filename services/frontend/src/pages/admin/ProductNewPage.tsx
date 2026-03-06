import { useNavigate } from 'react-router-dom';
import { useCreateProduct } from '@/hooks/useProducts';
import ProductForm from '@/components/product/ProductForm';

export default function ProductNewPage() {
  const navigate = useNavigate();
  const createProduct = useCreateProduct();

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900">Create Product</h1>
      <div className="mt-6 rounded-lg border bg-white p-6">
        <ProductForm
          onSubmit={data => createProduct.mutate(data, { onSuccess: () => navigate('/admin/products') })}
          isSubmitting={createProduct.isPending}
        />
      </div>
    </div>
  );
}
