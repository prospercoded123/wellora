import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const migrationUrl = process.env.DATABASE_URL_UNPOOLED;
if (!migrationUrl) {
  throw new Error('DATABASE_URL_UNPOOLED is required for database migrations');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/auth/auth.schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: migrationUrl,
  },
});
