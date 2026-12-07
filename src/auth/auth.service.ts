import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { AdminsService } from '../admins/admins.service';
import type { AdminJwtPayload } from '../admins/admins.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly admins: AdminsService,
    private readonly jwt: JwtService,
  ) {}

  async login(username: string, password: string) {
    const admin = await this.admins.findByUsername(username);
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    const ok = await bcrypt.compare(password, admin.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    return this.issueTokens(admin.id, admin.username, admin.role);
  }

  async refresh(refreshToken: string) {
    let payload: AdminJwtPayload;
    try {
      payload = await this.jwt.verifyAsync<AdminJwtPayload>(refreshToken, {
        secret: process.env.JWT_SECRET,
      });
    } catch {
      throw new UnauthorizedException('Невалидный refresh token');
    }

    const admin = await this.admins.findById(payload.adminId);
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Администратор не найден или деактивирован');
    }

    return this.issueTokens(admin.id, admin.username, admin.role);
  }

  private async issueTokens(adminId: number, username: string, role: string) {
    const payload: AdminJwtPayload = { adminId, username, role };

    const accessToken = await this.jwt.signAsync(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_ACCESS_TTL || '15m',
    });

    const refreshToken = await this.jwt.signAsync(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_REFRESH_TTL || '7d',
    });

    return { accessToken, refreshToken, admin: payload };
  }
}
