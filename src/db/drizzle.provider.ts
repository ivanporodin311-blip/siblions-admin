import { Provider } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export type DrizzleDB = PostgresJsDatabase<typeof schema>;

export const DRIZZLE = 'DRIZZLE_DB' as const;

export const drizzleProvider: Provider = {
  provide: DRIZZLE,
  useFactory: () => {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error('DATABASE_URL is not set. Check your .env file.');
    }
    const client = postgres(url);
    return drizzle(client, { schema });
  },
};
