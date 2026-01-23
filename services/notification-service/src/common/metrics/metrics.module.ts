import { Module } from '@nestjs/common';
import {
  PrometheusModule,
  makeCounterProvider,
} from '@willsoto/nestjs-prometheus';

@Module({
  imports: [PrometheusModule.register({ path: '/metrics' })],
  providers: [
    makeCounterProvider({
      name: 'notifications_created_total',
      help: 'Total notifications created',
      labelNames: ['event_type'],
    }),
  ],
  exports: [
    PrometheusModule,
    makeCounterProvider({
      name: 'notifications_created_total',
      help: 'Total notifications created',
      labelNames: ['event_type'],
    }),
  ],
})
export class MetricsModule {}
