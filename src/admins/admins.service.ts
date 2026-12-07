import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE, DrizzleDB } from '../db/drizzle.provider';
import { admins } from '../db/schema';

@Injectable()
export class AdminsService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findByUsername(username: string) {
    const [admin] = await this.db
      .select()
      .from(admins)
      .where(eq(admins.username, username))
      .limit(1);
    return admin ?? null;
  }

  async findById(id: number) {
    const [admin] = await this.db
      .select()
      .from(admins)
      .where(eq(admins.id, id))
      .limit(1);
    return admin ?? null;
  }

  async list() {
    return this.db.select().from(admins);
  }
}
