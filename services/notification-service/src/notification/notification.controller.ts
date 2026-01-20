import { Controller, Get } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { NotificationService } from './notification.service';
import {
  KafkaEventEnvelope,
  OrderCreatedData,
  PaymentCompletedData,
  PaymentFailedData,
} from './events/kafka-event.interface';
import { Notification } from './entities/notification.entity';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @EventPattern('order.created')
  async handleOrderCreated(
    @Payload() message: { value: KafkaEventEnvelope<OrderCreatedData> },
  ): Promise<void> {
    const { correlationId, data } = message.value;

    await this.notificationService.createNotification(
      'order.created',
      `New order ${data.orderId} created for $${data.totalAmount}`,
      {
        orderId: data.orderId,
        totalAmount: data.totalAmount,
        itemCount: data.items.length,
      },
      correlationId,
    );
  }

  @EventPattern('payment.completed')
  async handlePaymentCompleted(
    @Payload() message: { value: KafkaEventEnvelope<PaymentCompletedData> },
  ): Promise<void> {
    const { correlationId, data } = message.value;

    await this.notificationService.createNotification(
      'payment.completed',
      `Payment ${data.paymentId} completed for order ${data.orderId} ($${data.amount})`,
      data,
      correlationId,
    );
  }

  @EventPattern('payment.failed')
  async handlePaymentFailed(
    @Payload() message: { value: KafkaEventEnvelope<PaymentFailedData> },
  ): Promise<void> {
    const { correlationId, data } = message.value;

    await this.notificationService.createNotification(
      'payment.failed',
      `Payment ${data.paymentId} failed for order ${data.orderId}: ${data.reason}`,
      data,
      correlationId,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List all notifications' })
  @ApiResponse({
    status: 200,
    description: 'Returns all notifications ordered by creation date (newest first)',
    type: [Notification],
  })
  async findAll(): Promise<Notification[]> {
    return this.notificationService.findAll();
  }
}
