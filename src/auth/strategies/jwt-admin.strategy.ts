import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AdminsService } from '../../admins/admins.service';
import type { AdminJwtPayload } from '../../admins/admins.types';

@Injectable()
export class JwtAdminStrategy extends PassportStrategy(Strategy, 'jwt-admin') {
  constructor(private readonly admins: AdminsService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: { cookies?: Record<string, string> }): string | null =>
          req?.cookies?.admin_token ?? null,
      ]),
      secretOrKey: process.env.JWT_SECRET || 'dev_secret',
      ignoreExpiration: false,
    });
  }

  async validate(payload: AdminJwtPayload) {
    const admin = await this.admins.findById(payload.adminId);
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Администратор не найден или деактивирован');
    }
    return { adminId: admin.id, username: admin.username, role: admin.role };
  }
}
