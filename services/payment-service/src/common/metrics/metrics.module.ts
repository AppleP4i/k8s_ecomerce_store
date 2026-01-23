import { Module } from '@nestjs/common';
import {
  PrometheusModule,
  makeCounterProvider,
} from '@willsoto/nestjs-prometheus';

@Module({
  imports: [PrometheusModule.register({ path: '/metrics' })],
  providers: [
    makeCounterProvider({
      name: 'payment_success_total',
      help: 'Total successful payments',
    }),
    makeCounterProvider({
      name: 'payment_failure_total',
      help: 'Total failed payments',
    }),
  ],
  exports: [
    PrometheusModule,
    makeCounterProvider({
      name: 'payment_success_total',
      help: 'Total successful payments',
    }),
    makeCounterProvider({
      name: 'payment_failure_total',
      help: 'Total failed payments',
    }),
  ],
})
export class MetricsModule {}
