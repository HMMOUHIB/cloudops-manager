import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateEnvironmentDto, ListEnvironmentsQueryDto, UpdateEnvironmentDto } from './dto/environment.dto.js';

const include = {
  project: { select: { id: true, name: true } },
  _count: { select: { servers: true } },
} satisfies Prisma.EnvironmentInclude;

@Injectable()
export class EnvironmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async list(user: AuthUser, q: ListEnvironmentsQueryDto) {
    const where: Prisma.EnvironmentWhereInput = {
      AND: [
        this.access.environmentWhere(user),
        q.projectId ? { projectId: q.projectId } : {},
        q.type ? { type: q.type } : {},
        q.search ? { name: { contains: q.search, mode: 'insensitive' } } : {},
      ],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.environment.findMany({
        where,
        include,
        orderBy: orderBy(q, ['name', 'type', 'createdAt'], 'name'),
        ...skipTake(q),
      }),
      this.prisma.environment.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  async get(user: AuthUser, id: string) {
    const env = await this.prisma.environment.findFirst({
      where: { id, ...this.access.environmentWhere(user) },
      include,
    });
    if (!env) throw new NotFoundException('Environment not found');
    return env;
  }

  async create(user: AuthUser, dto: CreateEnvironmentDto) {
    await this.assertProject(user, dto.projectId);
    return this.prisma.environment.create({ data: dto, include });
  }

  async update(user: AuthUser, id: string, dto: UpdateEnvironmentDto) {
    await this.get(user, id);
    return this.prisma.environment.update({ where: { id }, data: dto, include });
  }

  async remove(user: AuthUser, id: string) {
    await this.get(user, id);
    await this.prisma.environment.delete({ where: { id } });
  }

  private async assertProject(user: AuthUser, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, ...this.access.projectWhere(user) },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');
  }
}
