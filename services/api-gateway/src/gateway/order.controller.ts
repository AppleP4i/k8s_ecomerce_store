import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Req,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiProperty,
} from '@nestjs/swagger';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { Request } from 'express';

// Documentation-only DTOs
class OrderItemDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', description: 'Product ID' })
  productId!: string;

  @ApiProperty({ example: 2, description: 'Quantity to order' })
  quantity!: number;
}

class CreateOrderDto {
  @ApiProperty({ type: [OrderItemDto], description: 'Order line items' })
  items!: OrderItemDto[];
}

@ApiTags('Orders')
@Controller('orders')
export class OrderController {
  private readonly orderServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.orderServiceUrl = this.configService.get<string>(
      'ORDER_SERVICE_URL',
      'http://localhost:3002',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create an order' })
  @ApiBody({ type: CreateOrderDto })
  @ApiResponse({ status: 201, description: 'Order created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request (invalid products or insufficient stock)' })
  async create(@Body() body: CreateOrderDto, @Req() req: Request) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.post(`${this.orderServiceUrl}/orders`, body, {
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

  @Get()
  @ApiOperation({ summary: 'List all orders' })
  @ApiResponse({ status: 200, description: 'List of orders' })
  async findAll(@Req() req: Request) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get(`${this.orderServiceUrl}/orders`, {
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

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by ID' })
  @ApiParam({ name: 'id', type: 'string', description: 'Order UUID' })
  @ApiResponse({ status: 200, description: 'Order found' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(@Param('id') id: string, @Req() req: Request) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get(`${this.orderServiceUrl}/orders/${id}`, {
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
