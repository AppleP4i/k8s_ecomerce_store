import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiProperty,
} from '@nestjs/swagger';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { Request } from 'express';

// Documentation-only DTOs (gateway passes through raw, no validation)
class CreateProductDto {
  @ApiProperty({ example: 'Wireless Mouse', description: 'Product name' })
  productName!: string;

  @ApiProperty({
    example: 'Ergonomic wireless mouse with USB receiver',
    description: 'Product description',
    required: false,
  })
  description?: string;

  @ApiProperty({ example: 29.99, description: 'Product price' })
  price!: number;

  @ApiProperty({ example: 100, description: 'Stock quantity' })
  stock!: number;

  @ApiProperty({ example: 'Electronics', description: 'Product category' })
  category!: string;
}

class UpdateProductDto {
  @ApiProperty({ example: 'Updated Mouse', required: false })
  productName?: string;

  @ApiProperty({ example: 'Updated description', required: false })
  description?: string;

  @ApiProperty({ example: 34.99, required: false })
  price?: number;

  @ApiProperty({ example: 'Electronics', required: false })
  category?: string;
}

class UpdateStockDto {
  @ApiProperty({ example: -5, description: 'Stock change amount (negative to decrement)' })
  quantity!: number;
}

@ApiTags('Products')
@Controller('products')
export class ProductController {
  private readonly productServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.productServiceUrl = this.configService.get<string>(
      'PRODUCT_SERVICE_URL',
      'http://localhost:3001',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a product' })
  @ApiBody({ type: CreateProductDto })
  @ApiResponse({ status: 201, description: 'Product created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(@Body() body: CreateProductDto, @Req() req: Request) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.post(`${this.productServiceUrl}/products`, body, {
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
  @ApiOperation({ summary: 'List all products' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by category' })
  @ApiResponse({ status: 200, description: 'List of products' })
  async findAll(@Query('category') category: string, @Req() req: Request) {
    try {
      const params: Record<string, string> = {};
      if (category) {
        params.category = category;
      }
      const { data } = await firstValueFrom(
        this.httpService.get(`${this.productServiceUrl}/products`, {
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

  @Get(':id')
  @ApiOperation({ summary: 'Get a product by ID' })
  @ApiParam({ name: 'id', type: 'string', description: 'Product UUID' })
  @ApiResponse({ status: 200, description: 'Product found' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findOne(@Param('id') id: string, @Req() req: Request) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get(`${this.productServiceUrl}/products/${id}`, {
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

  @Patch(':id')
  @ApiOperation({ summary: 'Update a product' })
  @ApiParam({ name: 'id', type: 'string', description: 'Product UUID' })
  @ApiBody({ type: UpdateProductDto })
  @ApiResponse({ status: 200, description: 'Product updated' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async update(
    @Param('id') id: string,
    @Body() body: UpdateProductDto,
    @Req() req: Request,
  ) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.patch(
          `${this.productServiceUrl}/products/${id}`,
          body,
          {
            headers: { 'x-correlation-id': req.headers['x-correlation-id'] as string },
          },
        ),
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

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a product' })
  @ApiParam({ name: 'id', type: 'string', description: 'Product UUID' })
  @ApiResponse({ status: 200, description: 'Product deleted' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async remove(@Param('id') id: string, @Req() req: Request) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.delete(`${this.productServiceUrl}/products/${id}`, {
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

  @Patch(':id/stock')
  @ApiOperation({ summary: 'Update product stock' })
  @ApiParam({ name: 'id', type: 'string', description: 'Product UUID' })
  @ApiBody({ type: UpdateStockDto })
  @ApiResponse({ status: 200, description: 'Stock updated' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async updateStock(
    @Param('id') id: string,
    @Body() body: UpdateStockDto,
    @Req() req: Request,
  ) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.patch(
          `${this.productServiceUrl}/products/${id}/stock`,
          body,
          {
            headers: { 'x-correlation-id': req.headers['x-correlation-id'] as string },
          },
        ),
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
