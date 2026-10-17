import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ListAlertsQueryDto } from './dto/alert.dto.js';

const include = {
  rule: { select: { id: true, name: true, metric: true, comparison: true, threshold: true } },
  server: {
    select: { id: true, name: true, environment: { select: { name: true, project: { select: { id: true, name: true } } } } },
  },
  acknowledgedBy: { select: { id: true, name: true } },
} satisfies Prisma.AlertInclude;

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly activity: ActivityService,
  ) {}

  async list(user: AuthUser, q: ListAlertsQueryDto) {
    const where: Prisma.AlertWhereInput = {
      AND: [
        this.access.alertWhere(user),
        q.status ? { status: q.status } : {},
        q.severity ? { severity: q.severity } : {},
        q.serverId ? { serverId: q.serverId } : {},
        q.projectId ? { server: { environment: { projectId: q.projectId } } } : {},
        q.search ? { message: { contains: q.search, mode: 'insensitive' } } : {},
      ],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.alert.findMany({
        where,
        include,
        orderBy: orderBy(q, ['triggeredAt', 'severity', 'status'], 'triggeredAt'),
        ...skipTake(q),
      }),
      this.prisma.alert.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  async get(user: AuthUser, id: string) {
    const alert = await this.prisma.alert.findFirst({ where: { id, ...this.access.alertWhere(user) }, include });
    if (!alert) throw new NotFoundException('Alert not found');
    return alert;
  }

  async acknowledge(user: AuthUser, id: string) {
    const alert = await this.get(user, id);
    if (alert.status !== 'OPEN') throw new ConflictException(`Only an OPEN alert can be acknowledged (is ${alert.status})`);
    const updated = await this.prisma.alert.update({
      where: { id },
      data: { status: 'ACKNOWLEDGED', acknowledgedAt: new Date(), acknowledgedById: user.id },
      include,
    });
    await this.log(user, 'alert.acknowledged', updated, `Alert on ${updated.server.name} acknowledged by ${user.name}`);
    return updated;
  }

  async resolve(user: AuthUser, id: string) {
    const alert = await this.get(user, id);
    if (alert.status === 'RESOLVED') throw new ConflictException('Alert is already resolved');
    const updated = await this.prisma.alert.update({
      where: { id },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
      include,
    });
    await this.log(user, 'alert.resolved', updated, `Alert on ${updated.server.name} resolved by ${user.name}`);
    return updated;
  }

  private log(user: AuthUser, action: string, alert: { id: string; server: { environment: { project: { id: string } } } }, summary: string) {
    return this.activity.log({
      actorId: user.id,
      action,
      entityType: 'Alert',
      entityId: alert.id,
      projectId: alert.server.environment.project.id,
      summary,
    });
  }
}
