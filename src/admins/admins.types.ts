export interface AdminJwtPayload {
  adminId: number;
  username: string;
  role: string;
  iat?: number;
  exp?: number;
}
