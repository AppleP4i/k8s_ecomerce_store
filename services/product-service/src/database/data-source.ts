import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { Product } from '../product/entities/product.entity';

dotenv.config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'product_db',
  entities: [Product],
  migrations: ['dist/database/migrations/*.js', 'dist/database/seeds/*.js'],
  synchronize: false,
});
