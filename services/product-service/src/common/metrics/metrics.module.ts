import { Module } from '@nestjs/common';
import {
  PrometheusModule,
  makeGaugeProvider,
} from '@willsoto/nestjs-prometheus';

@Module({
  imports: [PrometheusModule.register({ path: '/metrics' })],
  providers: [
    makeGaugeProvider({
      name: 'product_stock_gauge',
      help: 'Current stock level per product',
      labelNames: ['product_id'],
    }),
  ],
  exports: [
    PrometheusModule,
    makeGaugeProvider({
      name: 'product_stock_gauge',
      help: 'Current stock level per product',
      labelNames: ['product_id'],
    }),
  ],
})
export class MetricsModule {}
