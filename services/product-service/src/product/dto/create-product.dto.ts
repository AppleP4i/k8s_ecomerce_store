import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ description: 'Product name', example: 'Wireless Keyboard' })
  @IsString()
  productName: string;

  @ApiProperty({
    description: 'Product description',
    example: 'A compact wireless keyboard with Bluetooth connectivity',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Product price', example: 49.99 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ description: 'Stock quantity', example: 100 })
  @IsInt()
  @Min(0)
  stock: number;

  @ApiProperty({ description: 'Product category', example: 'Electronics' })
  @IsString()
  category: string;
}
