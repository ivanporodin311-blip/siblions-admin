# siblions-admin

Административный API бэкенд системы мероприятий **SibLions**.
Построен на **NestJS 11 + TypeScript + Drizzle ORM + PostgreSQL**, вынесен в отдельный
сервис от пользовательского портала. Авторизация администраторов — логин/пароль
(`bcryptjs`) с выдачей JWT в httpOnly cookies.

> Форк-перепись [`Voold/sibLions`](https://github.com/Voold/sibLions) под
> административную часть сайта. Схема БД унаследована без изменений для
> совместимости с пользовательским бэкендом; добавлена таблица `admins`.

## Стек

- **NestJS 11** — фреймворк
- **TypeScript 5** strict mode
- **Drizzle ORM** + **postgres.js** — доступ к PostgreSQL
- **Passport-JWT** + **@nestjs/jwt** — авторизация по cookie
- **class-validator** / **class-transformer** — валидация DTO
- **bcryptjs** — хеширование паролей
- **Docker / docker-compose** — контейнеризация

## Структура проекта

```
siblions-admin/
├── docker-compose.yml
├── Dockerfile
├── nest-cli.json
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── .env.example
└── src/
    ├── main.ts                       # bootstrap, CORS, ValidationPipe, prefix /api/admin
    ├── app.module.ts                 # корневой модуль
    ├── config/
    │   └── drizzle.config.ts         # конфиг drizzle-kit
    ├── db/
    │   ├── schema.ts                 # схема БД (admins + Voold schema)
    │   ├── drizzle.provider.ts       # NestJS-провайдер drizzle instance
    │   ├── migrate.ts                # запуск миграций
    │   └── seed.ts                   # сидинг дефолтного superadmin
    ├── common/
    │   ├── guards/jwt-admin.guard.ts
    │   ├── decorators/current-admin.decorator.ts
    │   ├── filters/all-exceptions.filter.ts
    │   └── interceptors/logging.interceptor.ts
    ├── admins/
    │   ├── admins.module.ts
    │   ├── admins.service.ts
    │   └── admins.types.ts
    ├── auth/
    │   ├── auth.module.ts
    │   ├── auth.controller.ts        # POST /login, /refresh, /logout; GET /me
    │   ├── auth.service.ts
    │   ├── strategies/jwt-admin.strategy.ts
    │   └── dto/login.dto.ts
    ├── users/
    │   ├── users.module.ts
    │   ├── users.controller.ts       # CRUD + adjustPoints
    │   ├── users.service.ts
    │   └── dto/
    │       ├── update-user.dto.ts
    │       └── adjust-points.dto.ts
    └── events/
        ├── events.module.ts
        ├── events.controller.ts      # CRUD + publish/unpublish + persons
        ├── events.service.ts
        └── dto/
            ├── create-event.dto.ts
            ├── update-event.dto.ts
            └── add-persons.dto.ts
```

## Установка и запуск

### Требования

- Node.js ≥ 20
- PostgreSQL ≥ 14

### 1. Локальная разработка

```bash
git clone https://github.com/ivanporodin311-blip/siblions-admin.git
cd siblions-admin
cp .env.example .env           # отредактируйте значения под себя
npm install
```

Применить схему к БД и засидить суперадмина:

```bash
npm run db:push                # синхронизация схемы без генерации миграций
# либо
npm run db:generate            # сгенерировать SQL-миграции в ./drizzle
npm run db:migrate             # применить миграции

npm run db:seed                # создать superadmin из .env
```

Запуск дев-сервера:

```bash
npm run start:dev              # http://localhost:3001, watch-режим
```

### 2. Через Docker

```bash
docker-compose up --build -d
```

Поднимутся два контейнера:
- **api** — `127.0.0.1:3001`
- **db** — PostgreSQL 15 на порту `7678`

После первого старта выполните сидинг суперадмина (контейнер `api`):

```bash
docker exec -it siblions_admin_api node dist/db/seed.js
```

## Конфигурация `.env`

| Переменная              | По умолчанию                          | Описание                                       |
| ----------------------- | ------------------------------------- | ---------------------------------------------- |
| `DATABASE_URL`          | `postgresql://postgres:password@...`  | Строка подключения к PostgreSQL                |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `postgres` / `password` / `siblions_db` | Используются docker-compose для инициализации PG |
| `PORT`                  | `3001`                                | Порт NestJS                                    |
| `NODE_ENV`              | `development`                         | Окружение                                      |
| `JWT_SECRET`            | —                                     | Секрет для подписи JWT (≥ 32 символа в проде)  |
| `JWT_ACCESS_TTL`        | `15m`                                 | TTL access-токена                              |
| `JWT_REFRESH_TTL`       | `7d`                                  | TTL refresh-токена                             |
| `CORS_ORIGINS`          | `http://localhost:5173,...`           | Разделённый запятыми список разрешённых origin |
| `COOKIE_SECURE`         | `false`                               | `secure: true` на cookie (выставить `true` за HTTPS) |
| `SEED_ADMIN_USERNAME`   | `admin`                               | Логин сидируемого суперадмина                  |
| `SEED_ADMIN_PASSWORD`   | `admin12345`                          | Пароль сидируемого суперадмина                 |
| `SEED_ADMIN_ROLE`       | `superadmin`                          | Роль сидируемого суперадмина                   |

## Схема БД

Полностью унаследована от `Voold/sibLions` для совместимости. Таблицы:

- **`admins`** ⭐ *новая* — администраторы (id, username, password_hash, role, is_active, last_login)
- `levels` — справочник уровней Lion
- `users` — пользователи системы
- `events` — мероприятия
- `registrations` — регистрации на мероприятия
- `points_history` — история начисления баллов
- `products` — товары магазина
- `orders` — заказы
- `user_achievements` — достижения

Подробная схема — в `src/db/schema.ts`.

## API — список эндпоинтов

Все эндпоинты под префиксом `/api/admin`. Открытые только `/auth/login`,
`/auth/refresh`, `/auth/logout`. Остальные требуют валидный cookie `admin_token`.

### Auth

| Метод | Путь                | Описание                              |
| ----- | ------------------- | ------------------------------------- |
| POST  | `/auth/login`       | Логин (username + password), ставит cookies |
| POST  | `/auth/refresh`     | Обновление access-токена по `admin_refresh_token` |
| POST  | `/auth/logout`      | Выход, очищает cookies                |
| GET   | `/auth/me`          | Текущий администратор (требует auth)  |

**Пример логина:**
```bash
curl -X POST http://localhost:3001/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin12345"}' \
  -c cookies.txt
```

Ответ:
```json
{
  "message": "Успешный вход",
  "admin": { "adminId": 1, "username": "admin", "role": "superadmin" }
}
```

### Users (требует auth)

| Метод | Путь                 | Описание                                          |
| ----- | -------------------- | ------------------------------------------------- |
| GET   | `/users`             | Список всех пользователей                         |
| GET   | `/users/:id`         | Пользователь по id                                |
| PATCH | `/users/:id`         | Обновить (firstName, role, isActive, points и т.д.) |
| DELETE| `/users/:id`         | Удалить пользователя                              |
| POST  | `/users/:id/points`  | Начислить/списать баллы `{delta, reason}`         |

**Пример начисления 50 баллов:**
```bash
curl -X POST http://localhost:3001/api/admin/users/1/points \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"delta":50,"reason":"Бонус за активность"}'
```

### Events (требует auth)

| Метод | Путь                  | Описание                                              |
| ----- | --------------------- | ----------------------------------------------------- |
| GET   | `/events`             | Список мероприятий (с датами, статусом, баллами)      |
| GET   | `/events/:uuid`       | Детальная информация + currentParticipants / currentFans |
| POST  | `/events`             | Создать мероприятие                                   |
| PATCH | `/events/:uuid`       | Частичное обновление                                  |
| DELETE| `/events/:uuid`       | Удалить                                               |
| POST  | `/events/:uuid/publish` | Перевести в статус `published`                      |
| POST  | `/events/:uuid/unpublish` | Перевести в статус `draft`                        |
| GET   | `/events/:uuid/persons` | Список зарегистрированных участников                |
| POST  | `/events/:uuid/persons` | Отметить посещаемость и начислить баллы `{userIds}` |

**Пример создания мероприятия:**
```bash
curl -X POST http://localhost:3001/api/admin/events \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "title":"Весенний турнир",
    "description":"Соревнование между командами",
    "eventType":"sport",
    "startDate":"2026-05-10T10:00:00.000Z",
    "endDate":"2026-05-10T14:00:00.000Z",
    "registrationDeadline":"2026-05-08T18:00:00.000Z",
    "participantPoints":20,
    "fanPoints":5,
    "maxParticipants":100,
    "location":"Главный корпус"
  }'
```

## Безопасность — что уже сделано

- ✅ Пароли хранятся как bcrypt-хеш (cost factor 10)
- ✅ JWT access + refresh в **httpOnly** cookies (не видны JS)
- ✅ `sameSite: lax`, опциональный `secure: true` через env
- ✅ Глобальная валидация DTO через `class-validator` (whitelist + forbidNonWhitelisted)
- ✅ Единый обработчик ошибок `AllExceptionsFilter` — не течёт стек-трейсы наружу
- ✅ Проверка `isActive` администратора на каждом запросе через `JwtAdminStrategy`

### Что стоит добавить для продакшена

- [ ] Rate-limit на `/auth/login` (`@nestjs/throttler`)
- [ ] Аудит-лог действий администратора (отдельная таблица `admin_audit_log`)
- [ ] Helmets / CSP-заголовки (`helmet` middleware)
- [ ] HTTPS-терминация за reverse-proxy (nginx/Caddy)
- [ ] Healthcheck-эндпоинт `/health` для Docker/K8s

## Скрипты npm

| Скрипт          | Назначение                                   |
| --------------- | -------------------------------------------- |
| `npm run build` | Сборка TS → `dist/`                          |
| `npm run start:dev` | Дев-сервер с watch                        |
| `npm run start:prod` | Прод-сервер из `dist/`                    |
| `npm run db:push` | Синхронизация схемы БД без миграций        |
| `npm run db:generate` | Сгенерировать SQL-миграции             |
| `npm run db:migrate` | Применить миграции из `./drizzle`        |
| `npm run db:seed` | Создать дефолтного superadmin из `.env`    |
| `npm run dock`   | `docker-compose up --build -d`              |

## Лицензия

ISC — см. `package.json`.
