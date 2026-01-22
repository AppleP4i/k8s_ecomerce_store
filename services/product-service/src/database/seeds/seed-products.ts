import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedProducts1772713719000 implements MigrationInterface {
  name = 'SeedProducts1772713719000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "products" ("product_name", "description", "price", "stock", "category") VALUES
      -- Electronics (5 items)
      ('Laptop', 'High-performance 15.6" laptop with 16GB RAM, 512GB SSD, and Intel Core i7 processor', 1299.99, 25, 'Electronics'),
      ('Wireless Headphones', 'Noise-cancelling over-ear Bluetooth headphones with 30-hour battery life', 199.99, 50, 'Electronics'),
      ('USB-C Hub', '7-in-1 USB-C hub with HDMI, USB 3.0, SD card reader, and PD charging', 49.99, 100, 'Electronics'),
      ('Mechanical Keyboard', 'RGB mechanical keyboard with Cherry MX Blue switches and aluminum frame', 129.99, 40, 'Electronics'),
      ('4K Monitor', '27-inch 4K UHD IPS monitor with HDR10 support and 99% sRGB coverage', 449.99, 15, 'Electronics'),

      -- Clothing (4 items)
      ('Cotton T-Shirt', 'Premium 100% organic cotton crew-neck t-shirt, available in multiple colors', 24.99, 80, 'Clothing'),
      ('Denim Jacket', 'Classic denim jacket with button closure and chest pockets', 79.99, 35, 'Clothing'),
      ('Running Shoes', 'Lightweight running shoes with responsive cushioning and breathable mesh upper', 119.99, 60, 'Clothing'),
      ('Wool Sweater', 'Merino wool crew-neck sweater, soft and warm for cold weather', 89.99, 45, 'Clothing'),

      -- Books (3 items)
      ('TypeScript Design Patterns', 'Comprehensive guide to design patterns implemented in TypeScript with real-world examples', 39.99, 70, 'Books'),
      ('Kubernetes in Action', 'In-depth guide to deploying and managing containerized applications with Kubernetes', 49.99, 55, 'Books'),
      ('Clean Architecture', 'A craftsman guide to software structure and design by Robert C. Martin', 34.99, 65, 'Books'),

      -- Home (3 items)
      ('LED Desk Lamp', 'Adjustable LED desk lamp with 5 brightness levels and USB charging port', 39.99, 90, 'Home'),
      ('Coffee Maker', '12-cup programmable drip coffee maker with thermal carafe and brew strength control', 69.99, 30, 'Home'),
      ('Stainless Steel Water Bottle', 'Double-wall vacuum insulated 750ml water bottle, keeps drinks cold 24h or hot 12h', 9.99, 100, 'Home')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "products" WHERE "product_name" IN (
        'Laptop', 'Wireless Headphones', 'USB-C Hub', 'Mechanical Keyboard', '4K Monitor',
        'Cotton T-Shirt', 'Denim Jacket', 'Running Shoes', 'Wool Sweater',
        'TypeScript Design Patterns', 'Kubernetes in Action', 'Clean Architecture',
        'LED Desk Lamp', 'Coffee Maker', 'Stainless Steel Water Bottle'
      )
    `);
  }
}
