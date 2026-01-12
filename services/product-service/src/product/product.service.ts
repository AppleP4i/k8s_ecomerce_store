import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Gauge } from 'prom-client';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectMetric('product_stock_gauge')
    private readonly stockGauge: Gauge<string>,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const product = this.productRepository.create(createProductDto);
    const saved = await this.productRepository.save(product);
    this.stockGauge.set({ product_id: saved.id }, saved.stock);
    return saved;
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOneBy({ id });
    if (!product) {
      throw new NotFoundException(`Product with ID "${id}" not found`);
    }
    return product;
  }

  async findAll(category?: string): Promise<Product[]> {
    const queryBuilder =
      this.productRepository.createQueryBuilder('product');
    if (category) {
      queryBuilder.where('product.category = :category', { category });
    }
    return queryBuilder.getMany();
  }

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    const product = await this.findOne(id);
    const merged = this.productRepository.merge(product, updateProductDto);
    const saved = await this.productRepository.save(merged);
    if (updateProductDto.stock !== undefined) {
      this.stockGauge.set({ product_id: saved.id }, saved.stock);
    }
    return saved;
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
    this.stockGauge.remove({ product_id: id });
  }

  async decrementStock(id: string, quantity: number): Promise<Product> {
    const product = await this.findOne(id);
    if (product.stock < quantity) {
      throw new BadRequestException(
        `Insufficient stock for product "${id}". Available: ${product.stock}, requested: ${quantity}`,
      );
    }
    product.stock -= quantity;
    const saved = await this.productRepository.save(product);
    this.stockGauge.set({ product_id: saved.id }, saved.stock);
    return saved;
  }
}
