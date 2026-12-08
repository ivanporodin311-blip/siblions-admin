/**
 * scripts/init-db.ts
 *
 * Применяет drizzle/0000_init.sql к БД через пакет `postgres`
 * (без psql / docker). Полезно на Windows / MinGW, где drizzle-kit push
 * глючит с интерактивными промптами.
 *
 * Запуск:
 *   npx tsx scripts/init-db.ts
 */
import { config } from 'dotenv';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import postgres from 'postgres';

config();

/** Сериализует ошибку со всеми own-свойствами (включая code, errno, address) */
function dumpError(err: unknown): string {
  if (err instanceof Error) {
    const extras: Record<string, unknown> = {};
    for (const key of Object.getOwnPropertyNames(err)) {
      if (key !== 'message' && key !== 'stack') {
        extras[key] = (err as Record<string, unknown>)[key];
      }
    }
    const extraStr = Object.keys(extras).length
      ? `\n  props: ${JSON.stringify(extras)}`
      : '';
    return `${err.message || '(empty message)'}${extraStr}`;
  }
  return JSON.stringify(err);
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('✗ DATABASE_URL is not set. Создайте .env из .env.example');
    process.exit(1);
  }

  const sqlPath = resolve(process.cwd(), 'drizzle', '0000_init.sql');

  let sqlContent: string;
  try {
    sqlContent = readFileSync(sqlPath, 'utf8');
  } catch {
    console.error(`✗ Не найден файл: ${sqlPath}`);
    process.exit(1);
  }

  const statements = sqlContent
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--[^\n]*/g, '')
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  console.log(`Найдено ${statements.length} SQL-стейтментов для выполнения`);
  console.log(`Подключение к: ${url.replace(/:[^:@/]+@/, ':***@')}\n`);

  // connect_timeout=5 чтобы не висеть 30 сек при ECONNREFUSED
  const client = postgres(url, {
    max: 1,
    connect_timeout: 5,
    connection: {
      application_name: 'siblions-admin-init',
    },
  });

  try {
    await client`SELECT 1 as test`;
    console.log('✓ Соединение с БД установлено\n');
  } catch (err) {
    console.error('✗ Не удалось подключиться к БД:');
    console.error(`  ${dumpError(err)}\n`);
    console.error(
      'Что это значит и что делать:\n' +
        '  • "connect ECONNREFUSED 127.0.0.1:5432" — PostgreSQL не запущен.\n' +
        '      → Запустите сервис (services.msc → postgresql-* → Запустить)\n' +
        '      → Или запустите Docker Desktop, затем: docker-compose up -d db\n' +
        '  • "password authentication failed for user postgres" — неверный пароль.\n' +
        '      → Поправьте DB_PASSWORD в .env\n' +
        '  • "database siblions_db does not exist" — нужно создать базу:\n' +
        '      → docker-compose up -d db, затем:\n' +
        '        docker exec siblions_admin_db psql -U postgres -c "CREATE DATABASE siblions_db;"\n' +
        '      → Либо локальным psql: createdb -U postgres siblions_db',
    );
    try {
      await client.end();
    } catch {
      // ignore
    }
    process.exit(1);
  }

  let ok = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i] as string;
    const preview = stmt.length > 70 ? `${stmt.substring(0, 70)}...` : stmt;
    try {
      await client.unsafe(stmt);
      ok += 1;
      console.log(`[${i + 1}/${statements.length}] OK: ${preview}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('already exists')) {
        skipped += 1;
        console.log(`[${i + 1}/${statements.length}] SKIP (exists): ${preview}`);
      } else {
        failed += 1;
        console.error(`[${i + 1}/${statements.length}] FAIL: ${preview}`);
        console.error(`  → ${dumpError(err)}`);
      }
    }
  }

  try {
    await client.end();
  } catch {
    // ignore
  }

  console.log(
    `\nГотово: OK=${ok}, skipped=${skipped}, failed=${failed}\n` +
      (failed === 0
        ? '✓ БД инициализирована. Запустите: npm run db:seed'
        : '✗ Были ошибки — проверьте вывод выше'),
  );

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Unexpected error:', dumpError(err));
  process.exit(1);
});
