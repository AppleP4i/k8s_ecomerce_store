import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { Payment } from '../payment/entities/payment.entity';

dotenv.config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'payment_db',
  entities: [Payment],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
});
