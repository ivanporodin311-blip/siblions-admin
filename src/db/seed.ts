import { config } from 'dotenv';
import bcrypt from 'bcryptjs';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { admins } from './schema';

config();

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set');
  }

  const username = process.env.SEED_ADMIN_USERNAME || 'admin';
  const password = process.env.SEED_ADMIN_PASSWORD || 'admin12345';
  const role = process.env.SEED_ADMIN_ROLE || 'superadmin';

  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  const existing = await db.select().from(admins).limit(1);
  if (existing.length > 0) {
    console.log('Admins already seeded, skipping.');
    await client.end();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db.insert(admins).values({ username, passwordHash, role });

  console.log(`Seeded ${role}: username=${username}`);
  console.log(`Password (from .env SEED_ADMIN_PASSWORD): ${'*'.repeat(password.length)}`);
  await client.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
