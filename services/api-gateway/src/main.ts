import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Use Winston as the NestJS logger
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  // Swagger setup
  const config = new DocumentBuilder()
    .setTitle('K8s E-Commerce API Gateway')
    .setDescription('Unified API gateway for all microservices')
    .setVersion('1.0')
    .addTag('Products', 'Product service operations')
    .addTag('Orders', 'Order service operations')
    .addTag('Payments', 'Payment service operations')
    .addTag('Notifications', 'Notification service operations')
    .addTag('Health', 'Health check endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  // Enable graceful shutdown hooks
  app.enableShutdownHooks();

  const port = process.env.PORT || 3000;
  await app.listen(port);
}
bootstrap();
