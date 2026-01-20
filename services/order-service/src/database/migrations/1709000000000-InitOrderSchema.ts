import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitOrderSchema1709000000000 implements MigrationInterface {
  name = 'InitOrderSchema1709000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for order status
    await queryRunner.query(
      `CREATE TYPE "public"."orders_order_status_enum" AS ENUM('PENDING', 'PAID', 'CANCELLED')`,
    );

    // Create orders table
    await queryRunner.query(
      `CREATE TABLE "orders" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "order_status" "public"."orders_order_status_enum" NOT NULL DEFAULT 'PENDING',
        "total_amount" numeric(10,2) NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id")
      )`,
    );

    // Create order_items table
    await queryRunner.query(
      `CREATE TABLE "order_items" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "product_id" uuid NOT NULL,
        "product_name" character varying(255) NOT NULL,
        "unit_price" numeric(10,2) NOT NULL,
        "quantity" integer NOT NULL,
        "orderId" uuid,
        CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id")
      )`,
    );

    // Add foreign key constraint
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Enable uuid-ossp extension if not already enabled
    await queryRunner.query(
      `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d"`,
    );
    await queryRunner.query(`DROP TABLE "order_items"`);
    await queryRunner.query(`DROP TABLE "orders"`);
    await queryRunner.query(
      `DROP TYPE "public"."orders_order_status_enum"`,
    );
  }
}
