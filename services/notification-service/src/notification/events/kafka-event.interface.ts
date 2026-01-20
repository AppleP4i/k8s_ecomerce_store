export interface KafkaEventEnvelope<T> {
  eventId: string;
  eventType: string;
  timestamp: string;
  correlationId: string;
  source: string;
  data: T;
}

export interface OrderCreatedData {
  orderId: string;
  items: Array<{
    productId: string;
    productName: string;
    price: number;
    quantity: number;
  }>;
  totalAmount: number;
}

export interface PaymentCompletedData {
  paymentId: string;
  orderId: string;
  amount: number;
}

export interface PaymentFailedData {
  paymentId: string;
  orderId: string;
  amount: number;
  reason: string;
}
