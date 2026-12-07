import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAdminStrategy } from './strategies/jwt-admin.strategy';
import { AdminsModule } from '../admins/admins.module';

@Module({
  imports: [
    AdminsModule,
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev_secret',
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAdminStrategy],
  exports: [AuthService],
})
export class AuthModule {}
