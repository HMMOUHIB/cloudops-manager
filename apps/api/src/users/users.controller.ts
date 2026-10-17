import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { IdParam } from '../common/decorators/id-param.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiPaginatedResponse } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import {
  ChangePasswordDto,
  CreateUserDto,
  ListUsersQueryDto,
  UpdateProfileDto,
  UpdateUserDto,
  UserDirectoryEntry,
  UserResponse,
} from './dto/user.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Patch('me')
  @ApiOperation({ summary: 'Update my profile (display name only; the role cannot be changed here)' })
  @ApiOkResponse({ type: UserResponse })
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user, dto);
  }

  @Post('me/password')
  @HttpCode(204)
  @ApiOperation({ summary: 'Change my password (revokes my existing tokens)' })
  @ApiNoContentResponse({ description: 'Password changed' })
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
    return this.users.changePassword(user, dto);
  }

  @Get('directory')
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Minimal list of active users (id, name, role) for assignee pickers' })
  @ApiOkResponse({ type: [UserDirectoryEntry] })
  directory() {
    return this.users.directory();
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'List users (ADMIN) with search, role / status filters and pagination' })
  @ApiPaginatedResponse(UserResponse)
  list(@Query() q: ListUsersQueryDto) {
    return this.users.list(q);
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Create a user with a given role (ADMIN)' })
  @ApiCreatedResponse({ type: UserResponse })
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Get(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get a user (ADMIN)' })
  @ApiOkResponse({ type: UserResponse })
  get(@IdParam() id: string) {
    return this.users.get(id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update name / role / activation / password of a user (ADMIN, not on yourself)' })
  @ApiOkResponse({ type: UserResponse })
  update(@CurrentUser() actor: AuthUser, @IdParam() id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(actor, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a user (ADMIN, never yourself or the last administrator)' })
  @ApiNoContentResponse({ description: 'User deleted' })
  remove(@CurrentUser() actor: AuthUser, @IdParam() id: string) {
    return this.users.remove(actor, id);
  }
}
