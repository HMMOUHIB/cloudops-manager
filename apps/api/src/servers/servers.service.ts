import { Injectable, NotFoundException } from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateServerDto, ListServersQueryDto, UpdateServerDto } from './dto/server.dto.js';

export const serverInclude = {
  environment: { select: { id: true, name: true, type: true, project: { select: { id: true, name: true } } } },
  _count: { select: { applications: true } },
  metrics: {
    take: 1,
    orderBy: { recordedAt: 'desc' },
    select: { cpuUsage: true, memoryUsage: true, storageUsage: true, isAvailable: true, responseTimeMs: true, recordedAt: true },
  },
} satisfies Prisma.ServerInclude;

type ServerRow = Prisma.ServerGetPayload<{ include: typeof serverInclude }>;
const present = ({ metrics, ...server }: ServerRow) => ({ ...server, latestMetric: metrics[0] ?? null });

@Injectable()
export class ServersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly activity: ActivityService,
  ) {}

  async list(user: AuthUser, q: ListServersQueryDto) {
    const where: Prisma.ServerWhereInput = {
      AND: [
        this.access.serverWhere(user),
        q.environmentId ? { environmentId: q.environmentId } : {},
        q.projectId ? { environment: { projectId: q.projectId } } : {},
        q.status ? { status: q.status } : {},
        q.provider ? { provider: q.provider } : {},
        q.region ? { region: { equals: q.region, mode: 'insensitive' } } : {},
        q.search
          ? {
              OR: [
                { name: { contains: q.search, mode: 'insensitive' } },
                { ipAddress: { contains: q.search } },
                { region: { contains: q.search, mode: 'insensitive' } },
              ],
            }
          : {},
      ],
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.server.findMany({
        where,
        include: serverInclude,
        orderBy: orderBy(q, ['name', 'status', 'provider', 'region', 'createdAt'], 'name'),
        ...skipTake(q),
      }),
      this.prisma.server.count({ where }),
    ]);
    return toPage(rows.map(present), total, q);
  }

  async get(user: AuthUser, id: string) {
    const row = await this.prisma.server.findFirst({
      where: { id, ...this.access.serverWhere(user) },
      include: serverInclude,
    });
    if (!row) throw new NotFoundException('Server not found');
    return present(row);
  }

  async create(user: AuthUser, dto: CreateServerDto) {
    const env = await this.prisma.environment.findFirst({
      where: { id: dto.environmentId, ...this.access.environmentWhere(user) },
      select: { id: true, projectId: true },
    });
    if (!env) throw new NotFoundException('Environment not found');
    const row = await this.prisma.server.create({ data: dto, include: serverInclude });
    await this.activity.log({
      actorId: user.id,
      action: 'server.created',
      entityType: 'Server',
      entityId: row.id,
      projectId: env.projectId,
      summary: `Server "${row.name}" created`,
    });
    return present(row);
  }

  async update(user: AuthUser, id: string, dto: UpdateServerDto) {
    const current = await this.get(user, id);
    const row = await this.prisma.server.update({ where: { id }, data: dto, include: serverInclude });
    await this.activity.log({
      actorId: user.id,
      action: 'server.updated',
      entityType: 'Server',
      entityId: id,
      projectId: current.environment.project.id,
      summary:
        dto.status && dto.status !== current.status
          ? `Server "${row.name}" status set to ${dto.status}`
          : `Server "${row.name}" updated`,
    });
    return present(row);
  }

  async remove(user: AuthUser, id: string) {
    const current = await this.get(user, id);
    await this.prisma.server.delete({ where: { id } });
    await this.activity.log({
      actorId: user.id,
      action: 'server.deleted',
      entityType: 'Server',
      projectId: current.environment.project.id,
      summary: `Server "${current.name}" deleted`,
    });
  }
}
