import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { AdjustPointsDto } from './dto/adjust-points.dto';
import { JwtAdminGuard } from '../common/guards/jwt-admin.guard';
import {
  AdminPayload,
  CurrentAdmin,
} from '../common/decorators/current-admin.decorator';

@Controller('users')
@UseGuards(JwtAdminGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list() {
    return this.users.list();
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.users.getById(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.users.delete(id);
  }

  @Post(':id/points')
  adjustPoints(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustPointsDto,
    @CurrentAdmin() admin: AdminPayload,
  ) {
    return this.users.adjustPoints(id, dto.delta, dto.reason, admin.adminId);
  }
}
