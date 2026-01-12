import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class DecrementStockDto {
  @ApiProperty({ description: 'Quantity to decrement', example: 1 })
  @IsInt()
  @Min(1)
  quantity: number;
}
