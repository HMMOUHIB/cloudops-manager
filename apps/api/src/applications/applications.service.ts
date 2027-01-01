import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateApplicationDto,
  ListApplicationsQueryDto,
  UpdateApplicationDto,
} from './dto/application.dto.js';

const include = {
  server: {
    select: {
      id: true,
      name: true,
      environment: { select: { id: true, name: true, type: true, project: { select: { id: true, name: true } } } },
    },
  },
} satisfies Prisma.ApplicationInclude;

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async list(user: AuthUser, q: ListApplicationsQueryDto) {
    const where: Prisma.ApplicationWhereInput = {
      AND: [
        this.access.applicationWhere(user),
        q.serverId ? { serverId: q.serverId } : {},
        q.environmentId ? { server: { environmentId: q.environmentId } } : {},
        q.projectId ? { server: { environment: { projectId: q.projectId } } } : {},
        q.status ? { status: q.status } : {},
        q.search
          ? {
              OR: [
                { name: { contains: q.search, mode: 'insensitive' } },
                { version: { contains: q.search, mode: 'insensitive' } },
              ],
            }
          : {},
      ],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.application.findMany({
        where,
        include,
        orderBy: orderBy(q, ['name', 'version', 'status', 'createdAt'], 'name'),
        ...skipTake(q),
      }),
      this.prisma.application.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  async get(user: AuthUser, id: string) {
    const app = await this.prisma.application.findFirst({
      where: { id, ...this.access.applicationWhere(user) },
      include,
    });
    if (!app) throw new NotFoundException('Application not found');
    return app;
  }

  async create(user: AuthUser, dto: CreateApplicationDto) {
    const server = await this.prisma.server.findFirst({
      where: { id: dto.serverId, ...this.access.serverWhere(user) },
      select: { id: true },
    });
    if (!server) throw new NotFoundException('Server not found');
    return this.prisma.application.create({ data: dto, include });
  }

  async update(user: AuthUser, id: string, dto: UpdateApplicationDto) {
    await this.get(user, id);
    return this.prisma.application.update({ where: { id }, data: dto, include });
  }

  async remove(user: AuthUser, id: string) {
    await this.get(user, id);
    await this.prisma.application.delete({ where: { id } });
  }
}
