import { Module } from '@nestjs/common';
import {
  PrometheusModule,
  makeCounterProvider,
} from '@willsoto/nestjs-prometheus';

@Module({
  imports: [PrometheusModule.register({ path: '/metrics' })],
  providers: [
    makeCounterProvider({
      name: 'gateway_requests_total',
      help: 'Total requests proxied through the gateway',
      labelNames: ['service', 'method'],
    }),
  ],
  exports: [PrometheusModule],
})
export class MetricsModule {}
