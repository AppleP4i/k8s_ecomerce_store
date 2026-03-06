import apiClient from './client';
import type { Product, CreateProductDto, UpdateProductDto } from '@/types';

export async function getProducts(category?: string): Promise<Product[]> {
  const params = category ? { category } : undefined;
  const { data } = await apiClient.get<Product[]>('/products', { params });
  return data;
}

export async function getProduct(id: string): Promise<Product> {
  const { data } = await apiClient.get<Product>(`/products/${id}`);
  return data;
}

export async function createProduct(dto: CreateProductDto): Promise<Product> {
  const { data } = await apiClient.post<Product>('/products', dto);
  return data;
}

export async function updateProduct(id: string, dto: UpdateProductDto): Promise<Product> {
  const { data } = await apiClient.patch<Product>(`/products/${id}`, dto);
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  await apiClient.delete(`/products/${id}`);
}
