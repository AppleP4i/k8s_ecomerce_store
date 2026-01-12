import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ProductController } from './product.controller';
import { OrderController } from './order.controller';
import { PaymentController } from './payment.controller';
import { NotificationController } from './notification.controller';

@Module({
  imports: [
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
  ],
  controllers: [
    ProductController,
    OrderController,
    PaymentController,
    NotificationController,
  ],
})
export class GatewayModule {}
