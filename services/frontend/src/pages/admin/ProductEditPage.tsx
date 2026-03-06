import { useParams, useNavigate } from 'react-router-dom';
import { useProduct, useUpdateProduct } from '@/hooks/useProducts';
import ProductForm from '@/components/product/ProductForm';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';

export default function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: product, isLoading, error } = useProduct(id!);
  const updateProduct = useUpdateProduct();

  if (isLoading) return <LoadingSpinner />;
  if (error || !product) return <ErrorAlert message="Failed to load product" />;

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900">Edit Product</h1>
      <div className="mt-6 rounded-lg border bg-white p-6">
        <ProductForm
          initialData={product}
          onSubmit={data => updateProduct.mutate({ id: id!, dto: data }, { onSuccess: () => navigate('/admin/products') })}
          isSubmitting={updateProduct.isPending}
        />
      </div>
    </div>
  );
}
