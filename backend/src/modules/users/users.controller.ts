import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthService } from '../auth/auth.service';
import { UsersService } from './users.service';
import { UpdateMeDto } from './dto/update-me.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AdminListUsersDto } from './dto/admin-list-users.dto';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';

@Controller()
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly auth: AuthService,
  ) {}

  @Get('users/me')
  async me(@CurrentUser('id') id: string) {
    const user = await this.users.getById(id);
    return { user: this.auth.toPublicUser(user) };
  }

  @Patch('users/me')
  async updateMe(@CurrentUser('id') id: string, @Body() dto: UpdateMeDto) {
    const user = await this.users.updateMe(id, dto);
    return { user: this.auth.toPublicUser(user) };
  }

  @Post('users/me/change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser('id') id: string,
    @Body() dto: ChangePasswordDto,
  ) {
    await this.users.changePassword(id, dto);
  }

  // -------- ADMIN --------
  @Roles('ADMIN')
  @Get('admin/users')
  adminList(@Query() dto: AdminListUsersDto) {
    return this.users.adminList(dto);
  }

  @Roles('ADMIN')
  @Get('admin/users/:id')
  adminGet(@Param('id') id: string) {
    return this.users.adminGet(id);
  }

  @Roles('ADMIN')
  @Patch('admin/users/:id')
  adminUpdate(
    @Param('id') id: string,
    @Body() dto: AdminUpdateUserDto,
    @CurrentUser('id') actorId: string,
  ) {
    return this.users.adminUpdate(id, dto, actorId);
  }

  @Roles('ADMIN')
  @Delete('admin/users/:id')
  adminDelete(@Param('id') id: string, @CurrentUser('id') actorId: string) {
    return this.users.adminDelete(id, actorId);
  }
}
