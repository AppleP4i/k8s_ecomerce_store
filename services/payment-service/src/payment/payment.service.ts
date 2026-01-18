import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientKafka } from '@nestjs/microservices';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Counter } from 'prom-client';
import { ClsService } from 'nestjs-cls';
import { v4 as uuid } from 'uuid';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { KafkaEventEnvelope } from './events/kafka-event.interface';

@Injectable()
export class PaymentService implements OnModuleInit {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @Inject('KAFKA_SERVICE')
    private readonly kafkaClient: ClientKafka,
    @InjectMetric('payment_success_total')
    private readonly successCounter: Counter<string>,
    @InjectMetric('payment_failure_total')
    private readonly failureCounter: Counter<string>,
    private readonly cls: ClsService,
  ) {}

  async onModuleInit() {
    await this.kafkaClient.connect();
  }

  async processPayment(orderData: {
    orderId: string;
    items: any[];
    totalAmount: number;
  }): Promise<void> {
    const correlationId = this.cls.getId() || uuid();

    // 1. Create payment record with PENDING status
    const payment = this.paymentRepository.create({
      orderId: orderData.orderId,
      amount: orderData.totalAmount,
      status: PaymentStatus.PENDING,
    });
    await this.paymentRepository.save(payment);

    this.logger.log(
      `Payment ${payment.id} created for order ${orderData.orderId} - amount: ${orderData.totalAmount} [correlationId=${correlationId}]`,
    );

    // 2. Simulate processing delay (1-3 seconds)
    await new Promise((resolve) =>
      setTimeout(resolve, 1000 + Math.random() * 2000),
    );

    // 3. Mock outcome: 90% success, 10% failure
    const isSuccess = Math.random() < 0.9;

    if (isSuccess) {
      // 4. SUCCESS path
      payment.status = PaymentStatus.COMPLETED;
      await this.paymentRepository.save(payment);

      const event: KafkaEventEnvelope<{
        paymentId: string;
        orderId: string;
        amount: number;
        status: string;
      }> = {
        eventId: uuid(),
        eventType: 'payment.completed',
        timestamp: new Date().toISOString(),
        correlationId,
        source: 'payment-service',
        data: {
          paymentId: payment.id,
          orderId: payment.orderId,
          amount: payment.amount,
          status: 'COMPLETED',
        },
      };

      this.kafkaClient.emit('payment.completed', {
        key: payment.orderId,
        value: event,
      });

      this.successCounter.inc();

      this.logger.log(
        `Payment ${payment.id} COMPLETED for order ${payment.orderId} [correlationId=${correlationId}]`,
      );
    } else {
      // 5. FAILURE path
      payment.status = PaymentStatus.FAILED;
      await this.paymentRepository.save(payment);

      const event: KafkaEventEnvelope<{
        paymentId: string;
        orderId: string;
        amount: number;
        status: string;
        reason: string;
      }> = {
        eventId: uuid(),
        eventType: 'payment.failed',
        timestamp: new Date().toISOString(),
        correlationId,
        source: 'payment-service',
        data: {
          paymentId: payment.id,
          orderId: payment.orderId,
          amount: payment.amount,
          status: 'FAILED',
          reason: 'Payment declined (simulated)',
        },
      };

      this.kafkaClient.emit('payment.failed', {
        key: payment.orderId,
        value: event,
      });

      this.failureCounter.inc();

      this.logger.log(
        `Payment ${payment.id} FAILED for order ${payment.orderId} - reason: Payment declined (simulated) [correlationId=${correlationId}]`,
      );
    }
  }

  async findByOrderId(orderId: string): Promise<Payment | null> {
    return this.paymentRepository.findOneBy({ orderId });
  }
}
