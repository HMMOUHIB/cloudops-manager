import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AddCommentDto,
  ChangeStatusDto,
  CreateIncidentDto,
  ListIncidentsQueryDto,
  UpdateIncidentDto,
} from './dto/incident.dto.js';
import { canTransition } from './incident-lifecycle.js';

const person = { select: { id: true, name: true } } as const;
const include = {
  project: { select: { id: true, name: true } },
  server: { select: { id: true, name: true } },
  assignee: person,
  reporter: person,
  _count: { select: { alerts: true } },
} satisfies Prisma.IncidentInclude;

const detailInclude = {
  ...include,
  events: { orderBy: { createdAt: 'asc' }, include: { author: person } },
  alerts: {
    orderBy: { triggeredAt: 'desc' },
    select: { id: true, severity: true, status: true, message: true, triggeredAt: true },
  },
} satisfies Prisma.IncidentInclude;

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly activity: ActivityService,
  ) {}

  async list(user: AuthUser, q: ListIncidentsQueryDto) {
    const where: Prisma.IncidentWhereInput = {
      AND: [
        this.access.incidentWhere(user),
        q.status ? { status: q.status } : {},
        q.severity ? { severity: q.severity } : {},
        q.projectId ? { projectId: q.projectId } : {},
        q.serverId ? { serverId: q.serverId } : {},
        q.assigneeId ? { assigneeId: q.assigneeId } : {},
        q.search
          ? {
              OR: [
                { title: { contains: q.search, mode: 'insensitive' } },
                { description: { contains: q.search, mode: 'insensitive' } },
              ],
            }
          : {},
      ],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.incident.findMany({
        where,
        include,
        orderBy: orderBy(q, ['startedAt', 'severity', 'status', 'title'], 'startedAt'),
        ...skipTake(q),
      }),
      this.prisma.incident.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  async get(user: AuthUser, id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { id, ...this.access.incidentWhere(user) },
      include: detailInclude,
    });
    if (!incident) throw new NotFoundException('Incident not found');
    return incident;
  }

  async create(user: AuthUser, dto: CreateIncidentDto) {
    const project = await this.prisma.project.findFirst({
      where: { id: dto.projectId, ...this.access.projectWhere(user) },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');
    if (dto.serverId) {
      const server = await this.prisma.server.findFirst({
        where: { id: dto.serverId, environment: { projectId: dto.projectId } },
        select: { id: true },
      });
      if (!server) throw new BadRequestException('serverId must be a server of the incident project');
    }
    if (dto.assigneeId) await this.assertUser(dto.assigneeId);
    const incident = await this.prisma.incident.create({
      data: {
        ...dto,
        reporterId: user.id,
        events: { create: { type: 'CREATED', message: `Incident opened by ${user.name}`, authorId: user.id } },
      },
      include: detailInclude,
    });
    await this.activity.log({
      actorId: user.id,
      action: 'incident.created',
      entityType: 'Incident',
      entityId: incident.id,
      projectId: incident.projectId,
      summary: `${incident.severity} incident "${incident.title}" opened`,
    });
    return incident;
  }

  async update(user: AuthUser, id: string, dto: UpdateIncidentDto) {
    await this.get(user, id);
    if (dto.assigneeId) await this.assertUser(dto.assigneeId);
    return this.prisma.incident.update({ where: { id }, data: dto, include: detailInclude });
  }

  async changeStatus(user: AuthUser, id: string, dto: ChangeStatusDto) {
    const incident = await this.get(user, id);
    if (!canTransition(incident.status, dto.status)) {
      throw new ConflictException(`Cannot move an incident from ${incident.status} to ${dto.status}`);
    }
    const resolved = dto.status === 'RESOLVED' || dto.status === 'CLOSED';
    const updated = await this.prisma.incident.update({
      where: { id },
      data: {
        status: dto.status,
        resolvedAt: resolved ? (incident.resolvedAt ?? new Date()) : null,
        events: {
          create: {
            type: 'STATUS_CHANGED',
            authorId: user.id,
            message: `${incident.status} -> ${dto.status}${dto.comment ? `: ${dto.comment}` : ''}`,
          },
        },
      },
      include: detailInclude,
    });
    await this.activity.log({
      actorId: user.id,
      action: 'incident.status',
      entityType: 'Incident',
      entityId: id,
      projectId: updated.projectId,
      summary: `Incident "${updated.title}" is now ${dto.status}`,
    });
    return updated;
  }

  async addComment(user: AuthUser, id: string, dto: AddCommentDto) {
    await this.get(user, id);
    return this.prisma.incidentEvent.create({
      data: { incidentId: id, type: 'COMMENT', message: dto.message, authorId: user.id },
      include: { author: person },
    });
  }

  private async assertUser(userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, isActive: true }, select: { id: true } });
    if (!user) throw new BadRequestException('assigneeId must be an active user');
  }
}
