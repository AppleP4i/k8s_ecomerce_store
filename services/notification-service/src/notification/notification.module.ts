import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { MetricsModule } from '../common/metrics/metrics.module';

@Module({
  imports: [TypeOrmModule.forFeature([Notification]), MetricsModule],
  controllers: [NotificationController],
  providers: [NotificationService],
})
export class NotificationModule {}
