-- =============================================================================
-- siblions-admin: full schema init
-- Запустите через psql:
--   psql "$DATABASE_URL" -f drizzle/0000_init.sql
-- Или в docker:
--   docker exec -i siblions_admin_db psql -U postgres -d siblions_db < drizzle/0000_init.sql
-- Скрипт идемпотентный: таблицы создаются через CREATE TABLE IF NOT EXISTS.
-- =============================================================================

-- =============================================================================
-- 0. Администраторы (новая таблица для siblions-admin)
-- =============================================================================
CREATE TABLE IF NOT EXISTS "admins" (
  "id" serial PRIMARY KEY NOT NULL,
  "username" varchar(150) NOT NULL UNIQUE,
  "password_hash" varchar(255) NOT NULL,
  "role" varchar(20) NOT NULL DEFAULT 'admin',
  "is_active" boolean NOT NULL DEFAULT true,
  "last_login" timestamp,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

-- =============================================================================
-- 1. Справочник уровней Lion
-- =============================================================================
CREATE TABLE IF NOT EXISTS "levels" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" varchar(100) NOT NULL,
  "min_points" integer NOT NULL,
  "bonus_percent" integer NOT NULL DEFAULT 0,
  "description" text,
  "benefits" text,
  "badge_image" varchar(255),
  "color" varchar(20),
  "requirements" text,
  CONSTRAINT "levels_min_points_unique" UNIQUE("min_points")
);

-- =============================================================================
-- 2. Пользователи
-- =============================================================================
CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL,
  "username" varchar(150) NOT NULL,
  "email" varchar(254) NOT NULL,
  "first_name" varchar(150),
  "last_name" varchar(150),
  "middle_name" varchar(150),
  "avatar" varchar(255),
  "birth_date" date,
  "faculty" varchar(100),
  "course" integer,
  "group_name" varchar(20),
  "phone" varchar(15),
  "telegram" varchar(50),
  "role" varchar(20) DEFAULT 'student',
  "tpu_id" varchar(20),
  "total_points" integer DEFAULT 0,
  "account_points" integer NOT NULL DEFAULT 0,
  "current_level_id" integer,
  "achievements" jsonb,
  "date_joined" timestamp DEFAULT now(),
  "last_login" timestamp,
  "is_active" boolean DEFAULT true,
  CONSTRAINT "users_username_unique" UNIQUE("username"),
  CONSTRAINT "users_tpu_id_unique" UNIQUE("tpu_id")
);

-- =============================================================================
-- 3. Товары / Мерч
-- =============================================================================
CREATE TABLE IF NOT EXISTS "products" (
  "id" serial PRIMARY KEY NOT NULL,
  "uuid" varchar(36) NOT NULL UNIQUE,
  "name" varchar(200) NOT NULL,
  "description" text,
  "category" varchar(20),
  "price" integer NOT NULL,
  "points" integer NOT NULL DEFAULT 0,
  "stock" integer DEFAULT 0,
  "status" varchar(20) DEFAULT 'active',
  "image" varchar(255),
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

-- =============================================================================
-- 4. Мероприятия
-- =============================================================================
CREATE TABLE IF NOT EXISTS "events" (
  "id" serial PRIMARY KEY NOT NULL,
  "uuid" varchar(36) NOT NULL UNIQUE,
  "title" varchar(200) NOT NULL,
  "description" text,
  "event_type" varchar(20),
  "status" varchar(20) DEFAULT 'draft',
  "start_date" timestamp NOT NULL,
  "end_date" timestamp NOT NULL,
  "registration_deadline" timestamp,
  "participant_points" integer DEFAULT 0,
  "fan_points" integer DEFAULT 0,
  "max_participants" integer DEFAULT 0,
  "location" varchar(200),
  "organizer_id" integer,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

-- =============================================================================
-- 5. Регистрации на мероприятия
-- =============================================================================
CREATE TABLE IF NOT EXISTS "registrations" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL,
  "event_id" integer NOT NULL,
  "role" varchar(20),
  "status" varchar(20) DEFAULT 'registered',
  "attended" boolean DEFAULT false,
  "attended_at" timestamp,
  "registered_at" timestamp DEFAULT now(),
  CONSTRAINT "registrations_user_id_event_id_unique" UNIQUE("user_id","event_id")
);

-- =============================================================================
-- 6. История начисления баллов
-- =============================================================================
CREATE TABLE IF NOT EXISTS "points_history" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL,
  "points" integer NOT NULL,
  "points_type" varchar(50),
  "description" varchar(255),
  "event_id" integer,
  "registration_id" integer,
  "created_at" timestamp DEFAULT now()
);

-- =============================================================================
-- 7. Заказы мерча
-- =============================================================================
CREATE TABLE IF NOT EXISTS "orders" (
  "id" serial PRIMARY KEY NOT NULL,
  "uuid" varchar(36) NOT NULL UNIQUE,
  "user_id" integer NOT NULL,
  "product_id" integer NOT NULL,
  "quantity" integer DEFAULT 1,
  "total_points" integer NOT NULL,
  "status" varchar(20) DEFAULT 'pending',
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

-- =============================================================================
-- 8. Достижения пользователей
-- =============================================================================
CREATE TABLE IF NOT EXISTS "user_achievements" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL,
  "achievement_type" varchar(50) NOT NULL,
  "title" varchar(100) NOT NULL,
  "description" text,
  "achieved_at" timestamp DEFAULT now(),
  "badge_image" varchar(255)
);

-- =============================================================================
-- Внешние ключи
-- ВАЖНО: PostgreSQL не поддерживает `ADD CONSTRAINT IF NOT EXISTS`.
-- Поэтому паттерн: DROP CONSTRAINT IF EXISTS + ADD CONSTRAINT — идемпотентно.
-- =============================================================================
ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_current_level_id_levels_id_fk";
ALTER TABLE "users"
  ADD CONSTRAINT "users_current_level_id_levels_id_fk"
  FOREIGN KEY ("current_level_id") REFERENCES "public"."levels"("id")
  ON DELETE set null ON UPDATE no action;

ALTER TABLE "events" DROP CONSTRAINT IF EXISTS "events_organizer_id_users_id_fk";
ALTER TABLE "events"
  ADD CONSTRAINT "events_organizer_id_users_id_fk"
  FOREIGN KEY ("organizer_id") REFERENCES "public"."users"("id")
  ON DELETE set null ON UPDATE no action;

ALTER TABLE "registrations" DROP CONSTRAINT IF EXISTS "registrations_user_id_users_id_fk";
ALTER TABLE "registrations"
  ADD CONSTRAINT "registrations_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
  ON DELETE cascade ON UPDATE no action;

ALTER TABLE "registrations" DROP CONSTRAINT IF EXISTS "registrations_event_id_events_id_fk";
ALTER TABLE "registrations"
  ADD CONSTRAINT "registrations_event_id_events_id_fk"
  FOREIGN KEY ("event_id") REFERENCES "public"."events"("id")
  ON DELETE cascade ON UPDATE no action;

ALTER TABLE "points_history" DROP CONSTRAINT IF EXISTS "points_history_user_id_users_id_fk";
ALTER TABLE "points_history"
  ADD CONSTRAINT "points_history_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
  ON DELETE cascade ON UPDATE no action;

ALTER TABLE "points_history" DROP CONSTRAINT IF EXISTS "points_history_event_id_events_id_fk";
ALTER TABLE "points_history"
  ADD CONSTRAINT "points_history_event_id_events_id_fk"
  FOREIGN KEY ("event_id") REFERENCES "public"."events"("id")
  ON DELETE set null ON UPDATE no action;

ALTER TABLE "points_history" DROP CONSTRAINT IF EXISTS "points_history_registration_id_registrations_id_fk";
ALTER TABLE "points_history"
  ADD CONSTRAINT "points_history_registration_id_registrations_id_fk"
  FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id")
  ON DELETE set null ON UPDATE no action;

ALTER TABLE "orders" DROP CONSTRAINT IF EXISTS "orders_user_id_users_id_fk";
ALTER TABLE "orders"
  ADD CONSTRAINT "orders_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
  ON DELETE cascade ON UPDATE no action;

ALTER TABLE "orders" DROP CONSTRAINT IF EXISTS "orders_product_id_products_id_fk";
ALTER TABLE "orders"
  ADD CONSTRAINT "orders_product_id_products_id_fk"
  FOREIGN KEY ("product_id") REFERENCES "public"."products"("id")
  ON DELETE restrict ON UPDATE no action;

ALTER TABLE "user_achievements" DROP CONSTRAINT IF EXISTS "user_achievements_user_id_users_id_fk";
ALTER TABLE "user_achievements"
  ADD CONSTRAINT "user_achievements_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
  ON DELETE cascade ON UPDATE no action;

-- =============================================================================
-- Индексы
-- =============================================================================
CREATE INDEX IF NOT EXISTS "idx_users_tpu_id" ON "users" USING btree ("tpu_id");
CREATE INDEX IF NOT EXISTS "idx_registrations_event" ON "registrations" USING btree ("event_id");
CREATE INDEX IF NOT EXISTS "idx_points_history_user" ON "points_history" USING btree ("user_id");

-- =============================================================================
-- Готово
-- =============================================================================
-- Теперь можно запускать:
--   npm run db:seed
--   npm run start:dev
