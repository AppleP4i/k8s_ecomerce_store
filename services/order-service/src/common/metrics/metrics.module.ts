import { Module } from '@nestjs/common';
import {
  PrometheusModule,
  makeCounterProvider,
} from '@willsoto/nestjs-prometheus';

@Module({
  imports: [PrometheusModule.register({ path: '/metrics' })],
  providers: [
    makeCounterProvider({
      name: 'orders_created_total',
      help: 'Total number of orders created',
    }),
  ],
  exports: [
    PrometheusModule,
    makeCounterProvider({
      name: 'orders_created_total',
      help: 'Total number of orders created',
    }),
  ],
})
export class MetricsModule {}
