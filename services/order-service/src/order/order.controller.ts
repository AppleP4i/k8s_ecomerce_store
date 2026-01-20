import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseUUIDPipe,
  Logger,
} from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderStatus } from './entities/order.entity';
import { KafkaEventEnvelope } from './events/kafka-event.interface';

@Controller('orders')
@ApiTags('orders')
export class OrderController {
  private readonly logger = new Logger(OrderController.name);

  constructor(private readonly orderService: OrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({ status: 201, description: 'Order created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or insufficient stock' })
  async create(@Body() createOrderDto: CreateOrderDto): Promise<Order> {
    return this.orderService.createOrder(createOrderDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all orders' })
  @ApiResponse({ status: 200, description: 'List of all orders' })
  async findAll(): Promise<Order[]> {
    return this.orderService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by ID' })
  @ApiResponse({ status: 200, description: 'Order found' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Order> {
    return this.orderService.findOne(id);
  }

  @EventPattern('payment.completed')
  async handlePaymentCompleted(
    @Payload() message: KafkaEventEnvelope<{ orderId: string }>,
  ): Promise<void> {
    this.logger.log(
      `Payment completed for order: ${message.data.orderId}`,
    );
    await this.orderService.updateStatus(
      message.data.orderId,
      OrderStatus.PAID,
    );
  }

  @EventPattern('payment.failed')
  async handlePaymentFailed(
    @Payload() message: KafkaEventEnvelope<{ orderId: string }>,
  ): Promise<void> {
    this.logger.log(
      `Payment failed for order: ${message.data.orderId}`,
    );
    await this.orderService.updateStatus(
      message.data.orderId,
      OrderStatus.CANCELLED,
    );
  }
}
