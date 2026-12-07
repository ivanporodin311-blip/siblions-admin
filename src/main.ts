import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: false });

  const origins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(cookieParser());

  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'X-Requested-With',
    ],
  });

  // Глобальная валидация DTO: whitelist отсекает лишние поля,
  // forbidNonWhitelisted — выбрасывает 400 на лишних полях,
  // transform — приводит строки к Date/number автоматически.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Все эндпоинты под префиксом /api/admin/*
  app.setGlobalPrefix('api/admin');

  const port = Number(process.env.PORT) || 3001;
  await app.listen(port);

  new Logger('Bootstrap').log(
    `siblions-admin running at http://localhost:${port} (prefix: /api/admin)`,
  );
}

bootstrap();
