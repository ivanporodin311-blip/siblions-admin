import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { AddPersonsDto } from './dto/add-persons.dto';
import { JwtAdminGuard } from '../common/guards/jwt-admin.guard';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Controller('events')
@UseGuards(JwtAdminGuard)
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  list() {
    return this.events.list();
  }

  @Get(':uuid')
  getByUuid(@Param('uuid') uuid: string) {
    if (!UUID_REGEX.test(uuid)) {
      throw new BadRequestException('Invalid event uuid');
    }
    return this.events.getByUuid(uuid);
  }

  @Post()
  create(@Body() dto: CreateEventDto) {
    return this.events.create({
      title: dto.title,
      description: dto.description,
      eventType: dto.eventType,
      status: dto.status,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
      registrationDeadline: dto.registrationDeadline
        ? new Date(dto.registrationDeadline)
        : undefined,
      participantPoints: dto.participantPoints,
      fanPoints: dto.fanPoints,
      maxParticipants: dto.maxParticipants,
      location: dto.location,
      organizerId: dto.organizerId,
    });
  }

  @Patch(':uuid')
  update(@Param('uuid') uuid: string, @Body() dto: UpdateEventDto) {
    if (!UUID_REGEX.test(uuid)) {
      throw new BadRequestException('Invalid event uuid');
    }
    return this.events.update(uuid, {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.eventType !== undefined ? { eventType: dto.eventType } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.startDate !== undefined
        ? { startDate: new Date(dto.startDate) }
        : {}),
      ...(dto.endDate !== undefined ? { endDate: new Date(dto.endDate) } : {}),
      ...(dto.registrationDeadline !== undefined
        ? { registrationDeadline: new Date(dto.registrationDeadline) }
        : {}),
      ...(dto.participantPoints !== undefined
        ? { participantPoints: dto.participantPoints }
        : {}),
      ...(dto.fanPoints !== undefined ? { fanPoints: dto.fanPoints } : {}),
      ...(dto.maxParticipants !== undefined
        ? { maxParticipants: dto.maxParticipants }
        : {}),
      ...(dto.location !== undefined ? { location: dto.location } : {}),
    });
  }

  @Delete(':uuid')
  remove(@Param('uuid') uuid: string) {
    if (!UUID_REGEX.test(uuid)) {
      throw new BadRequestException('Invalid event uuid');
    }
    return this.events.delete(uuid);
  }

  @Post(':uuid/publish')
  publish(@Param('uuid') uuid: string) {
    if (!UUID_REGEX.test(uuid)) {
      throw new BadRequestException('Invalid event uuid');
    }
    return this.events.setStatus(uuid, 'published');
  }

  @Post(':uuid/unpublish')
  unpublish(@Param('uuid') uuid: string) {
    if (!UUID_REGEX.test(uuid)) {
      throw new BadRequestException('Invalid event uuid');
    }
    return this.events.setStatus(uuid, 'draft');
  }

  @Get(':uuid/persons')
  getPersons(@Param('uuid') uuid: string) {
    if (!UUID_REGEX.test(uuid)) {
      throw new BadRequestException('Invalid event uuid');
    }
    return this.events.getPersons(uuid);
  }

  @Post(':uuid/persons')
  addPersons(@Param('uuid') uuid: string, @Body() dto: AddPersonsDto) {
    if (!UUID_REGEX.test(uuid)) {
      throw new BadRequestException('Invalid event uuid');
    }
    return this.events.addPersons(uuid, dto.userIds);
  }
}
