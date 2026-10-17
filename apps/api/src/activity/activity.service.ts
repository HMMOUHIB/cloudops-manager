import { Global, Injectable, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface ActivityInput {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  projectId?: string | null;
  summary: string;
}

/** Writes the operational activity feed shown on the dashboard. */
@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  log(input: ActivityInput) {
    return this.prisma.activityLog.create({ data: input });
  }
}

@Global()
@Module({ providers: [ActivityService], exports: [ActivityService] })
export class ActivityModule {}
