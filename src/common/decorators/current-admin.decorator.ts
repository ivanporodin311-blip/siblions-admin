import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AdminPayload {
  adminId: number;
  username: string;
  role: string;
}

/**
 * Декоратор @CurrentAdmin() возвращает текущего администратора из request.user
 * (заполняется JwtAdminStrategy после валидации JWT).
 *
 * Можно использовать так:
 *   @CurrentAdmin() admin: AdminPayload
 *   @CurrentAdmin('adminId') adminId: number
 */
export const CurrentAdmin = createParamDecorator(
  (data: keyof AdminPayload | undefined, ctx: ExecutionContext): AdminPayload | unknown => {
    const request = ctx.switchToHttp().getRequest();
    const admin = request.user as AdminPayload | undefined;
    return data ? admin?.[data] : admin;
  },
);
