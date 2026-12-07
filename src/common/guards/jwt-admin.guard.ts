import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard для защиты эндпоинтов админки.
 * Использует стратегию 'jwt-admin', которая читает JWT из cookie `admin_token`.
 */
@Injectable()
export class JwtAdminGuard extends AuthGuard('jwt-admin') {}
