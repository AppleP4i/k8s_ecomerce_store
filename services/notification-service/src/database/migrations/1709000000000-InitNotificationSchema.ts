import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitNotificationSchema1709000000000
  implements MigrationInterface
{
  name = 'InitNotificationSchema1709000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp"
    `);

    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "event_type" character varying(100) NOT NULL,
        "message" text NOT NULL,
        "metadata" jsonb,
        "correlation_id" uuid,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "notifications"`);
  }
}
