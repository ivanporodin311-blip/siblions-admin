import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { DRIZZLE, DrizzleDB } from '../db/drizzle.provider';
import { events, registrations, users, pointsHistory } from '../db/schema';

export interface CreateEventInput {
  title: string;
  description?: string;
  eventType?: string;
  status?: string;
  startDate: Date;
  endDate: Date;
  registrationDeadline?: Date;
  participantPoints?: number;
  fanPoints?: number;
  maxParticipants?: number;
  location?: string;
  organizerId?: number;
}

export interface UpdateEventInput {
  title?: string;
  description?: string;
  eventType?: string;
  status?: string;
  startDate?: Date;
  endDate?: Date;
  registrationDeadline?: Date;
  participantPoints?: number;
  fanPoints?: number;
  maxParticipants?: number;
  location?: string;
}

@Injectable()
export class EventsService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async list() {
    return this.db
      .select({
        uuid: events.uuid,
        title: events.title,
        status: events.status,
        eventType: events.eventType,
        startDate: events.startDate,
        endDate: events.endDate,
        location: events.location,
        participantPoints: events.participantPoints,
        fanPoints: events.fanPoints,
        maxParticipants: events.maxParticipants,
        createdAt: events.createdAt,
      })
      .from(events);
  }

  async getByUuid(uuid: string) {
    const [event] = await this.db
      .select()
      .from(events)
      .where(eq(events.uuid, uuid))
      .limit(1);
    if (!event) {
      throw new NotFoundException('Мероприятие не найдено');
    }

    const [participantCount] = await this.db
      .select({ count: count() })
      .from(registrations)
      .where(
        and(eq(registrations.eventId, event.id), eq(registrations.role, 'participant')),
      );

    const [fanCount] = await this.db
      .select({ count: count() })
      .from(registrations)
      .where(and(eq(registrations.eventId, event.id), eq(registrations.role, 'fan')));

    return {
      ...event,
      currentParticipants: participantCount?.count ?? 0,
      currentFans: fanCount?.count ?? 0,
    };
  }

  async create(input: CreateEventInput) {
    const uuid = randomUUID();
    const [created] = await this.db
      .insert(events)
      .values({
        uuid,
        title: input.title,
        description: input.description,
        eventType: input.eventType,
        status: input.status ?? 'draft',
        startDate: input.startDate,
        endDate: input.endDate,
        registrationDeadline: input.registrationDeadline,
        participantPoints: input.participantPoints ?? 0,
        fanPoints: input.fanPoints ?? 0,
        maxParticipants: input.maxParticipants ?? 0,
        location: input.location,
        organizerId: input.organizerId,
      })
      .returning({ uuid: events.uuid });

    return { uuid: created.uuid, message: 'Мероприятие создано' };
  }

  async update(uuid: string, input: UpdateEventInput) {
    const [existing] = await this.db
      .select()
      .from(events)
      .where(eq(events.uuid, uuid))
      .limit(1);
    if (!existing) {
      throw new NotFoundException('Мероприятие не найдено');
    }

    const nextStart = input.startDate ?? existing.startDate;
    const nextEnd = input.endDate ?? existing.endDate;
    if (nextEnd < nextStart) {
      throw new BadRequestException('endDate должна быть больше или равна startDate');
    }

    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.eventType !== undefined) updateData.eventType = input.eventType;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.startDate !== undefined) updateData.startDate = input.startDate;
    if (input.endDate !== undefined) updateData.endDate = input.endDate;
    if (input.registrationDeadline !== undefined)
      updateData.registrationDeadline = input.registrationDeadline;
    if (input.participantPoints !== undefined)
      updateData.participantPoints = input.participantPoints;
    if (input.fanPoints !== undefined) updateData.fanPoints = input.fanPoints;
    if (input.maxParticipants !== undefined)
      updateData.maxParticipants = input.maxParticipants;
    if (input.location !== undefined) updateData.location = input.location;

    const [updated] = await this.db
      .update(events)
      .set(updateData)
      .where(eq(events.uuid, uuid))
      .returning();

    return updated;
  }

  async delete(uuid: string) {
    const [deleted] = await this.db
      .delete(events)
      .where(eq(events.uuid, uuid))
      .returning({ uuid: events.uuid });
    if (!deleted) {
      throw new NotFoundException('Мероприятие не найдено');
    }
    return { uuid: deleted.uuid, deleted: true };
  }

  async setStatus(uuid: string, status: string) {
    const [updated] = await this.db
      .update(events)
      .set({ status, updatedAt: new Date() })
      .where(eq(events.uuid, uuid))
      .returning({ uuid: events.uuid, status: events.status });
    if (!updated) {
      throw new NotFoundException('Мероприятие не найдено');
    }
    return updated;
  }

  async getPersons(uuid: string) {
    const [event] = await this.db
      .select()
      .from(events)
      .where(eq(events.uuid, uuid))
      .limit(1);
    if (!event) {
      throw new NotFoundException('Мероприятие не найдено');
    }

    const persons = await this.db
      .select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        totalPoints: users.totalPoints,
        registrationId: registrations.id,
        role: registrations.role,
        attended: registrations.attended,
        registeredAt: registrations.registeredAt,
      })
      .from(registrations)
      .innerJoin(users, eq(registrations.userId, users.id))
      .where(eq(registrations.eventId, event.id));

    return { count: persons.length, persons };
  }

  /**
   * Отметить участников как присутствовавших и начислить им баллы.
   * Каждый указанный userId должен быть зарегистрирован на мероприятие.
   */
  async addPersons(uuid: string, userIds: number[]) {
    const [event] = await this.db
      .select()
      .from(events)
      .where(eq(events.uuid, uuid))
      .limit(1);
    if (!event) {
      throw new NotFoundException('Мероприятие не найдено');
    }
    if (!event.participantPoints) {
      throw new BadRequestException('У мероприятия не настроены participantPoints');
    }
    if (userIds.length === 0) {
      throw new BadRequestException('userIds не может быть пустым');
    }

    const results: { userId: number; points: number; registered: boolean }[] = [];
    const now = new Date();

    for (const userId of userIds) {
      const [reg] = await this.db
        .select()
        .from(registrations)
        .where(
          and(eq(registrations.userId, userId), eq(registrations.eventId, event.id)),
        )
        .limit(1);
      if (!reg) {
        // Если пользователь не зарегистрирован — пропускаем, но не падаем
        continue;
      }

      await this.db
        .update(registrations)
        .set({ attended: true, attendedAt: now })
        .where(eq(registrations.id, reg.id));

      const [u] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const currentPoints = u?.totalPoints ?? 0;
      const currentAccount = u?.accountPoints ?? 0;
      const newPoints = currentPoints + event.participantPoints;
      const newAccount = Math.max(currentAccount, newPoints);

      await this.db
        .update(users)
        .set({ totalPoints: newPoints, accountPoints: newAccount })
        .where(eq(users.id, userId));

      await this.db.insert(pointsHistory).values({
        userId,
        points: event.participantPoints,
        pointsType: 'event_attendance',
        description: `Attendance at ${event.title}`,
        eventId: event.id,
        registrationId: reg.id,
      });

      results.push({ userId, points: event.participantPoints, registered: true });
    }

    return { message: 'Баллы начислены', results };
  }
}
