import {
  Controller,
  Get,
  Query,
  Req,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { Request } from 'express';

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  private readonly paymentServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.paymentServiceUrl = this.configService.get<string>(
      'PAYMENT_SERVICE_URL',
      'http://localhost:3003',
    );
  }

  @Get()
  @ApiOperation({ summary: 'List payments, optionally filtered by order ID' })
  @ApiQuery({ name: 'orderId', required: false, description: 'Filter by order ID' })
  @ApiResponse({ status: 200, description: 'List of payments' })
  async findAll(@Query('orderId') orderId: string, @Req() req: Request) {
    try {
      const params: Record<string, string> = {};
      if (orderId) {
        params.orderId = orderId;
      }
      const { data } = await firstValueFrom(
        this.httpService.get(`${this.paymentServiceUrl}/payments`, {
          params,
          headers: { 'x-correlation-id': req.headers['x-correlation-id'] as string },
        }),
      );
      return data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new HttpException(
          error.response?.data || 'Service unavailable',
          error.response?.status || HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      throw error;
    }
  }
}
