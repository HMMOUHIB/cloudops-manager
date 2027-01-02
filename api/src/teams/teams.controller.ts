import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { PageQueryDto } from '../common/dto/page-query.dto';
import { UserRole } from '../users/entities/user.entity';
import { SaveTeamDto } from './dto/save-team.dto';
import { TeamsService } from './teams.service';

@Controller('teams')
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Get()
  findAll(@Query() query: PageQueryDto) {
    return this.teamsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.teamsService.findOne(id);
  }

  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() dto: SaveTeamDto) {
    return this.teamsService.create(dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  rename(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveTeamDto) {
    return this.teamsService.rename(id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.teamsService.remove(id);
  }

  @Roles(UserRole.ADMIN)
  @Put(':id/members/:userId')
  addMember(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.teamsService.addMember(id, userId);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id/members/:userId')
  removeMember(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.teamsService.removeMember(id, userId);
  }

  @Roles(UserRole.ADMIN)
  @Put(':id/projects/:projectId')
  assignProject(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.teamsService.assignProject(id, projectId);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id/projects/:projectId')
  unassignProject(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.teamsService.unassignProject(id, projectId);
  }
}
