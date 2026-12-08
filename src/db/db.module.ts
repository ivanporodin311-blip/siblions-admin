import { Global, Module } from '@nestjs/common';
import { drizzleProvider } from './drizzle.provider';

/**
 * Глобальный модуль БД.
 *
 * `@Global()` + `exports` делают провайдер DRIZZLE доступным во всех модулях
 * приложения без необходимости импортировать DbModule в каждый @Module.
 */
@Global()
@Module({
  providers: [drizzleProvider],
  exports: [drizzleProvider],
})
export class DbModule {}
