import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateAlertRuleDto, ListAlertRulesQueryDto, UpdateAlertRuleDto } from './dto/alert-rule.dto.js';

const include = {
  project: { select: { id: true, name: true } },
  server: { select: { id: true, name: true } },
} satisfies Prisma.AlertRuleInclude;

@Injectable()
export class AlertRulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly activity: ActivityService,
  ) {}

  async list(user: AuthUser, q: ListAlertRulesQueryDto) {
    const where: Prisma.AlertRuleWhereInput = {
      AND: [
        this.access.alertRuleWhere(user),
        q.projectId ? { projectId: q.projectId } : {},
        q.serverId ? { serverId: q.serverId } : {},
        q.metric ? { metric: q.metric } : {},
        q.severity ? { severity: q.severity } : {},
        q.enabled !== undefined ? { enabled: q.enabled } : {},
        q.search ? { name: { contains: q.search, mode: 'insensitive' } } : {},
      ],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.alertRule.findMany({
        where,
        include,
        orderBy: orderBy(q, ['name', 'severity', 'threshold', 'createdAt'], 'createdAt'),
        ...skipTake(q),
      }),
      this.prisma.alertRule.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  async get(user: AuthUser, id: string) {
    const rule = await this.prisma.alertRule.findFirst({
      where: { id, ...this.access.alertRuleWhere(user) },
      include,
    });
    if (!rule) throw new NotFoundException('Alert rule not found');
    return rule;
  }

  async create(user: AuthUser, dto: CreateAlertRuleDto) {
    const project = await this.prisma.project.findFirst({
      where: { id: dto.projectId, ...this.access.projectWhere(user) },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');
    if (dto.serverId) await this.assertServerInProject(dto.serverId, dto.projectId);
    const rule = await this.prisma.alertRule.create({ data: dto, include });
    await this.activity.log({
      actorId: user.id,
      action: 'alert-rule.created',
      entityType: 'AlertRule',
      entityId: rule.id,
      projectId: rule.projectId,
      summary: `Alert rule "${rule.name}" created`,
    });
    return rule;
  }

  async update(user: AuthUser, id: string, dto: UpdateAlertRuleDto) {
    const current = await this.get(user, id);
    if (dto.serverId) await this.assertServerInProject(dto.serverId, current.projectId);
    return this.prisma.alertRule.update({ where: { id }, data: dto, include });
  }

  async remove(user: AuthUser, id: string) {
    await this.get(user, id);
    await this.prisma.alertRule.delete({ where: { id } });
  }

  private async assertServerInProject(serverId: string, projectId: string) {
    const server = await this.prisma.server.findFirst({
      where: { id: serverId, environment: { projectId } },
      select: { id: true },
    });
    if (!server) throw new BadRequestException('serverId must be a server of the rule project');
  }
}
