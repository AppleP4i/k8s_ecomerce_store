import { Inject, Injectable, LoggerService } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Counter } from 'prom-client';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Notification } from './entities/notification.entity';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectMetric('notifications_created_total')
    private readonly notificationsCounter: Counter<string>,
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly logger: LoggerService,
  ) {}

  async createNotification(
    eventType: string,
    message: string,
    metadata: Record<string, any>,
    correlationId?: string,
  ): Promise<Notification> {
    const notification = this.notificationRepository.create({
      eventType,
      message,
      metadata,
      correlationId,
    });

    const saved = await this.notificationRepository.save(notification);

    this.notificationsCounter.inc({ event_type: eventType });

    this.logger.log(
      JSON.stringify({
        message: 'Notification created',
        eventType,
        correlationId,
        notificationId: saved.id,
      }),
      'NotificationService',
    );

    return saved;
  }

  async findAll(): Promise<Notification[]> {
    return this.notificationRepository.find({
      order: { createdAt: 'DESC' },
    });
  }
}
