import {
  Controller,
  Get,
  Query,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PaymentService } from './payment.service';

@Controller('payments')
@ApiTags('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @EventPattern('order.created')
  async handleOrderCreated(
    @Payload() message: any,
  ): Promise<void> {
    // KafkaJS wraps the payload — extract value from message
    const eventData = message?.value || message;
    const orderData = eventData?.data || eventData;

    await this.paymentService.processPayment({
      orderId: orderData.orderId,
      items: orderData.items,
      totalAmount: orderData.totalAmount,
    });
  }

  @Get()
  @ApiOperation({ summary: 'Get payment status by order ID' })
  @ApiQuery({
    name: 'orderId',
    required: true,
    type: String,
    description: 'Order ID (UUID)',
  })
  @ApiResponse({ status: 200, description: 'Payment found' })
  @ApiResponse({ status: 400, description: 'orderId is required' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async findByOrderId(@Query('orderId') orderId: string) {
    if (!orderId) {
      throw new BadRequestException('orderId query parameter is required');
    }

    const payment = await this.paymentService.findByOrderId(orderId);
    if (!payment) {
      throw new NotFoundException(
        `Payment not found for order ID: ${orderId}`,
      );
    }

    return payment;
  }
}
