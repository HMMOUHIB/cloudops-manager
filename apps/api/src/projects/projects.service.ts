import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AssignUserDto, CreateProjectDto, ListProjectsQueryDto, UpdateProjectDto } from './dto/project.dto.js';

const listInclude = {
  team: { select: { id: true, name: true } },
  _count: { select: { environments: true, assignments: true } },
} satisfies Prisma.ProjectInclude;

const detailInclude = {
  ...listInclude,
  environments: {
    orderBy: { name: 'asc' },
    select: { id: true, name: true, type: true, _count: { select: { servers: true } } },
  },
  assignments: {
    orderBy: { assignedAt: 'asc' },
    select: {
      id: true,
      userId: true,
      assignedAt: true,
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  },
} satisfies Prisma.ProjectInclude;

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly activity: ActivityService,
  ) {}

  async list(user: AuthUser, q: ListProjectsQueryDto) {
    const where: Prisma.ProjectWhereInput = {
      AND: [
        this.access.projectWhere(user),
        q.status ? { status: q.status } : {},
        q.teamId ? { teamId: q.teamId } : {},
        q.search
          ? {
              OR: [
                { name: { contains: q.search, mode: 'insensitive' } },
                { description: { contains: q.search, mode: 'insensitive' } },
              ],
            }
          : {},
      ],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        include: listInclude,
        orderBy: orderBy(q, ['name', 'createdAt', 'status'], 'createdAt'),
        ...skipTake(q),
      }),
      this.prisma.project.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  async get(user: AuthUser, id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, ...this.access.projectWhere(user) },
      include: detailInclude,
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async create(user: AuthUser, dto: CreateProjectDto) {
    if (dto.teamId) await this.assertTeam(dto.teamId);
    const project = await this.prisma.project.create({
      data: { ...dto, createdById: user.id },
      include: listInclude,
    });
    await this.activity.log({
      actorId: user.id,
      action: 'project.created',
      entityType: 'Project',
      entityId: project.id,
      projectId: project.id,
      summary: `Project "${project.name}" created`,
    });
    return project;
  }

  async update(user: AuthUser, id: string, dto: UpdateProjectDto) {
    await this.get(user, id);
    if (dto.teamId) await this.assertTeam(dto.teamId);
    const project = await this.prisma.project.update({ where: { id }, data: dto, include: listInclude });
    await this.activity.log({
      actorId: user.id,
      action: 'project.updated',
      entityType: 'Project',
      entityId: id,
      projectId: id,
      summary: `Project "${project.name}" updated`,
    });
    return project;
  }

  async remove(user: AuthUser, id: string) {
    const project = await this.get(user, id);
    await this.prisma.project.delete({ where: { id } });
    await this.activity.log({
      actorId: user.id,
      action: 'project.deleted',
      entityType: 'Project',
      summary: `Project "${project.name}" deleted`,
    });
  }

  async assign(user: AuthUser, projectId: string, dto: AssignUserDto) {
    await this.get(user, projectId);
    if (!(await this.prisma.user.findUnique({ where: { id: dto.userId }, select: { id: true } }))) {
      throw new NotFoundException('User not found');
    }
    const exists = await this.prisma.projectAssignment.findUnique({
      where: { projectId_userId: { projectId, userId: dto.userId } },
    });
    if (exists) throw new ConflictException('User is already assigned to this project');
    return this.prisma.projectAssignment.create({
      data: { projectId, userId: dto.userId },
      select: {
        id: true,
        userId: true,
        assignedAt: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async unassign(user: AuthUser, projectId: string, userId: string) {
    await this.get(user, projectId);
    const found = await this.prisma.projectAssignment.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    if (!found) throw new NotFoundException('Assignment not found');
    await this.prisma.projectAssignment.delete({ where: { projectId_userId: { projectId, userId } } });
  }

  private async assertTeam(teamId: string) {
    if (!(await this.prisma.team.findUnique({ where: { id: teamId }, select: { id: true } }))) {
      throw new NotFoundException('Team not found');
    }
  }
}
