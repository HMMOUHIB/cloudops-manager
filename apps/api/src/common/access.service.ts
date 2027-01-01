import { Global, Injectable, Module } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { AuthUser } from './types.js';

/**
 * Resource-level authorization. A user can see a project when they are ADMIN, are directly assigned to it,
 * or belong to its team. Every other resource inherits visibility through the chain
 * Application -> Server -> Environment -> Project, so guessing an id never grants access:
 * queries built with these filters simply return nothing (the API answers 404).
 */
@Injectable()
export class AccessService {
  projectWhere(user: AuthUser): Prisma.ProjectWhereInput {
    if (user.role === 'ADMIN') return {};
    return {
      OR: [{ assignments: { some: { userId: user.id } } }, { team: { memberships: { some: { userId: user.id } } } }],
    };
  }

  environmentWhere(user: AuthUser): Prisma.EnvironmentWhereInput {
    return { project: this.projectWhere(user) };
  }

  serverWhere(user: AuthUser): Prisma.ServerWhereInput {
    return { environment: this.environmentWhere(user) };
  }

  applicationWhere(user: AuthUser): Prisma.ApplicationWhereInput {
    return { server: this.serverWhere(user) };
  }

  alertRuleWhere(user: AuthUser): Prisma.AlertRuleWhereInput {
    return { project: this.projectWhere(user) };
  }

  alertWhere(user: AuthUser): Prisma.AlertWhereInput {
    return { server: this.serverWhere(user) };
  }

  incidentWhere(user: AuthUser): Prisma.IncidentWhereInput {
    return { project: this.projectWhere(user) };
  }

  teamWhere(user: AuthUser): Prisma.TeamWhereInput {
    if (user.role === 'ADMIN') return {};
    return { memberships: { some: { userId: user.id } } };
  }
}

@Global()
@Module({ providers: [AccessService], exports: [AccessService] })
export class AccessModule {}
