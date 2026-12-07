import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAdminGuard } from '../common/guards/jwt-admin.guard';
import {
  AdminPayload,
  CurrentAdmin,
} from '../common/decorators/current-admin.decorator';

const ACCESS_COOKIE_MS = 15 * 60 * 1000; // 15 минут
const REFRESH_COOKIE_MS = 7 * 24 * 60 * 60 * 1000; // 7 дней

const cookieOpts = () => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: 'lax' as const,
  path: '/',
});

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { accessToken, refreshToken, admin } = await this.auth.login(
      dto.username,
      dto.password,
    );
    res.cookie('admin_token', accessToken, {
      ...cookieOpts(),
      maxAge: ACCESS_COOKIE_MS,
    });
    res.cookie('admin_refresh_token', refreshToken, {
      ...cookieOpts(),
      maxAge: REFRESH_COOKIE_MS,
    });
    return { message: 'Успешный вход', admin };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.admin_refresh_token;
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token отсутствует');
    }
    const { accessToken, refreshToken: newRefresh, admin } =
      await this.auth.refresh(refreshToken);
    res.cookie('admin_token', accessToken, {
      ...cookieOpts(),
      maxAge: ACCESS_COOKIE_MS,
    });
    res.cookie('admin_refresh_token', newRefresh, {
      ...cookieOpts(),
      maxAge: REFRESH_COOKIE_MS,
    });
    return { message: 'Токены обновлены', admin };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('admin_token', cookieOpts());
    res.clearCookie('admin_refresh_token', cookieOpts());
    return { message: 'Вы вышли из системы' };
  }

  @Get('me')
  @UseGuards(JwtAdminGuard)
  async me(@CurrentAdmin() admin: AdminPayload) {
    return { admin };
  }
}
