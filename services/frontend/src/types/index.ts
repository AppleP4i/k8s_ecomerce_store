export interface Product {
  id: string;
  productName: string;
  description: string | null;
  price: number;
  stock: number;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductDto {
  productName: string;
  description?: string;
  price: number;
  stock: number;
  category: string;
}

export interface UpdateProductDto {
  productName?: string;
  description?: string;
  price?: number;
  stock?: number;
  category?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderDto {
  items: { productId: string; quantity: number }[];
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  eventType: string;
  message: string;
  metadata: Record<string, unknown> | null;
  correlationId: string | null;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
