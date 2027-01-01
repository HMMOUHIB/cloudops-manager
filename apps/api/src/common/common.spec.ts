import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PageQueryDto } from './dto/page-query.dto.js';
import { mapException } from './filters/all-exceptions.filter.js';
import { RolesGuard } from './guards/roles.guard.js';
import { AccessService } from './access.service.js';
import { orderBy, skipTake, toPage } from './pagination.js';
import type { AuthUser } from './types.js';

const user = (role: AuthUser['role']): AuthUser => ({ id: 'u1', email: 'u@x.io', name: 'U', role });

describe('pagination helpers', () => {
  const q = Object.assign(new PageQueryDto(), { page: 3, limit: 10 });

  it('computes skip/take', () => {
    expect(skipTake(q)).toEqual({ skip: 20, take: 10 });
  });

  it('builds page metadata with at least one page', () => {
    expect(toPage([], 0, q).meta).toEqual({ page: 3, limit: 10, total: 0, totalPages: 1 });
    expect(toPage([1], 25, q).meta.totalPages).toBe(3);
  });

  it('only sorts on whitelisted fields', () => {
    const asc = Object.assign(new PageQueryDto(), { sortBy: 'name', order: 'asc' as const });
    expect(orderBy(asc, ['name', 'createdAt'], 'createdAt')).toEqual({ name: 'asc' });
    const injected = Object.assign(new PageQueryDto(), { sortBy: 'passwordHash; DROP TABLE' });
    expect(orderBy(injected, ['name', 'createdAt'], 'createdAt')).toEqual({ createdAt: 'desc' });
  });
});

describe('AccessService', () => {
  const access = new AccessService();

  it('gives ADMIN an unrestricted project filter', () => {
    expect(access.projectWhere(user('ADMIN'))).toEqual({});
    expect(access.teamWhere(user('ADMIN'))).toEqual({});
  });

  it('restricts DEVOPS and VIEWER to assigned projects or team projects', () => {
    for (const role of ['DEVOPS', 'VIEWER'] as const) {
      const where = access.projectWhere(user(role));
      expect(where.OR).toHaveLength(2);
      expect(JSON.stringify(where)).toContain('u1');
    }
  });

  it('derives server visibility from the project chain', () => {
    expect(JSON.stringify(access.serverWhere(user('VIEWER')))).toContain('environment');
    expect(JSON.stringify(access.applicationWhere(user('VIEWER')))).toContain('server');
  });
});

describe('RolesGuard', () => {
  const ctx = (role: string | undefined, roles?: string[]) => {
    const handler = () => undefined;
    const reflector = { getAllAndOverride: () => roles } as unknown as Reflector;
    return {
      guard: new RolesGuard(reflector),
      context: {
        getHandler: () => handler,
        getClass: () => class {},
        switchToHttp: () => ({ getRequest: () => ({ user: role ? { role } : undefined }) }),
      } as never,
    };
  };

  it('lets everyone through when no role is required', () => {
    const { guard, context } = ctx('VIEWER');
    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows a listed role and forbids the others', () => {
    expect(() => ctx('DEVOPS', ['ADMIN', 'DEVOPS']).guard.canActivate(ctx('DEVOPS', ['ADMIN', 'DEVOPS']).context)).not.toThrow();
    const { guard, context } = ctx('VIEWER', ['ADMIN', 'DEVOPS']);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});

describe('mapException', () => {
  it('keeps HttpException status and message', () => {
    expect(mapException(new NotFoundException('nope'))).toMatchObject({ statusCode: 404, message: 'nope' });
  });

  it('flattens validation message arrays', () => {
    const body = mapException(new BadRequestException(['a must be x', 'b must be y']));
    expect(body).toMatchObject({ message: 'Validation failed', errors: ['a must be x', 'b must be y'] });
  });

  it('hides internals of unexpected errors', () => {
    const body = mapException(new Error('connection string postgres://secret'));
    expect(body).toEqual({ statusCode: 500, error: 'Internal Server Error', message: 'Internal server error' });
  });
});
