import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ClientKafka } from '@nestjs/microservices';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Counter } from 'prom-client';
import { ClsService } from 'nestjs-cls';
import { v4 as uuid } from 'uuid';
import { firstValueFrom } from 'rxjs';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { KafkaEventEnvelope } from './events/kafka-event.interface';

@Injectable()
export class OrderService implements OnModuleInit {
  private readonly logger = new Logger(OrderService.name);
  private readonly productServiceUrl: string;

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject('KAFKA_SERVICE')
    private readonly kafkaClient: ClientKafka,
    @InjectMetric('orders_created_total')
    private readonly ordersCreatedCounter: Counter<string>,
    private readonly cls: ClsService,
  ) {
    this.productServiceUrl =
      this.configService.get<string>('PRODUCT_SERVICE_URL') ||
      'http://localhost:3001';
  }

  async onModuleInit() {
    await this.kafkaClient.connect();
  }

  async createOrder(dto: CreateOrderDto): Promise<Order> {
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;

    // Validate products and get snapshots
    for (const item of dto.items) {
      let product: any;
      try {
        const response = await firstValueFrom(
          this.httpService.get(
            `${this.productServiceUrl}/products/${item.productId}`,
          ),
        );
        product = response.data;
      } catch (error: any) {
        throw new BadRequestException(
          `Product ${item.productId} not found or product service unavailable`,
        );
      }

      if (product.stock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${product.productName}. Available: ${product.stock}, Requested: ${item.quantity}`,
        );
      }

      // Decrement stock via product-service
      try {
        await firstValueFrom(
          this.httpService.patch(
            `${this.productServiceUrl}/products/${item.productId}/stock`,
            { quantity: item.quantity },
          ),
        );
      } catch (error: any) {
        throw new BadRequestException(
          `Failed to decrement stock for product ${item.productId}`,
        );
      }

      const orderItem = new OrderItem();
      orderItem.productId = item.productId;
      orderItem.productName = product.productName;
      orderItem.unitPrice = product.price;
      orderItem.quantity = item.quantity;
      orderItems.push(orderItem);

      totalAmount += Number(product.price) * item.quantity;
    }

    // Create and save order
    const order = this.orderRepository.create({
      status: OrderStatus.PENDING,
      totalAmount,
      items: orderItems,
    });

    const savedOrder = await this.orderRepository.save(order);

    // Emit order.created Kafka event
    const correlationId = this.cls.getId() || uuid();
    const event: KafkaEventEnvelope<any> = {
      eventId: uuid(),
      eventType: 'order.created',
      timestamp: new Date().toISOString(),
      correlationId,
      source: 'order-service',
      data: {
        orderId: savedOrder.id,
        items: savedOrder.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
        })),
        totalAmount: savedOrder.totalAmount,
      },
    };

    this.kafkaClient.emit('order.created', {
      key: savedOrder.id,
      value: event,
    });

    this.logger.log(
      `Order created: ${savedOrder.id}, correlationId: ${correlationId}`,
    );

    // Increment metrics counter
    this.ordersCreatedCounter.inc();

    return savedOrder;
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }

  async findAll(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: ['items'],
    });
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order> {
    const order = await this.findOne(id);
    order.status = status;
    return this.orderRepository.save(order);
  }
}
