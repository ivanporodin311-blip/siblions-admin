import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { InferInsertModel } from 'drizzle-orm';
import { DRIZZLE, DrizzleDB } from '../db/drizzle.provider';
import { users, pointsHistory } from '../db/schema';

type UserInsert = InferInsertModel<typeof users>;
type UserUpdate = Partial<UserInsert>;

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async list() {
    return this.db.select().from(users);
  }

  async getById(id: number) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    if (!user) {
      throw new NotFoundException(`Пользователь #${id} не найден`);
    }
    return user;
  }

  async update(id: number, data: UserUpdate) {
    await this.getById(id); // проверяем существование
    const [updated] = await this.db
      .update(users)
      .set({ ...data, lastLogin: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async delete(id: number) {
    await this.getById(id);
    await this.db.delete(users).where(eq(users.id, id));
    return { id, deleted: true };
  }

  /**
   * Начислить или списать баллы пользователю от имени администратора.
   * Записывает запись в points_history с типом 'admin_adjustment'.
   */
  async adjustPoints(
    userId: number,
    delta: number,
    reason: string,
    adminId: number,
  ) {
    const user = await this.getById(userId);
    const newTotal = Math.max(0, (user.totalPoints ?? 0) + delta);
    const newAccount = Math.max(0, (user.accountPoints ?? 0) + delta);

    await this.db
      .update(users)
      .set({ totalPoints: newTotal, accountPoints: newAccount })
      .where(eq(users.id, userId));

    await this.db.insert(pointsHistory).values({
      userId,
      points: delta,
      pointsType: 'admin_adjustment',
      description: `[admin#${adminId}] ${reason}`,
    });

    return {
      userId,
      delta,
      reason,
      totalPoints: newTotal,
      accountPoints: newAccount,
    };
  }
}
