import 'dotenv/config';
import { Global, Module } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DATABASE_POOL, DRIZZLE_DATABASE } from './database.constants';
import { databaseSchema } from './database.schema';
import { DatabaseService } from './database.service';

@Global()
@Module({
  providers: [
    DatabaseService,
    {
      provide: DATABASE_POOL,
      useFactory: () => {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
          throw new Error('DATABASE_URL is required to start the backend');
        }

        return new Pool({
          connectionString,
          max: 10,
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 30_000,
          application_name: 'wellora-api',
        });
      },
    },
    {
      provide: DRIZZLE_DATABASE,
      inject: [DATABASE_POOL],
      useFactory: (pool: Pool) => drizzle(pool, { schema: databaseSchema }),
    },
  ],
  exports: [DATABASE_POOL, DRIZZLE_DATABASE, DatabaseService],
})
export class DatabaseModule {}
