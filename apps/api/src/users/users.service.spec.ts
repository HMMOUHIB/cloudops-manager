import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { UsersService } from './users.service.js';

const admin = { id: 'a1', email: 'a@x.io', name: 'Admin', role: 'ADMIN' as const };

function service(rows: Record<string, any>, otherAdmins = 0) {
  const prisma = {
    user: {
      findUnique: async ({ where }: any) => rows[where.id] ?? null,
      count: async () => otherAdmins,
      update: async ({ data }: any) => data,
      delete: async () => undefined,
    },
  };
  return new UsersService(prisma as never);
}

describe('UsersService rules', () => {
  const target = (role: string) => ({ id: 't1', role, isActive: true });

  it('forbids changing your own role or activation', async () => {
    const svc = service({ a1: { id: 'a1', role: 'ADMIN', isActive: true } }, 1);
    await expect(svc.update(admin, 'a1', { role: 'VIEWER' })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(svc.update(admin, 'a1', { isActive: false })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('forbids deleting yourself', async () => {
    await expect(service({}).remove(admin, 'a1')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('keeps at least one active administrator', async () => {
    const svc = service({ t1: target('ADMIN') }, 0);
    await expect(svc.update(admin, 't1', { role: 'DEVOPS' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.update(admin, 't1', { isActive: false })).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.remove(admin, 't1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('allows demoting an administrator when another one remains, and revokes their tokens', async () => {
    const svc = service({ t1: target('ADMIN') }, 1);
    const data: any = await svc.update(admin, 't1', { role: 'DEVOPS' });
    expect(data.role).toBe('DEVOPS');
    expect(data.tokenVersion).toEqual({ increment: 1 });
  });

  it('a name-only update does not revoke tokens', async () => {
    const svc = service({ t1: target('VIEWER') });
    const data: any = await svc.update(admin, 't1', { name: 'New Name' });
    expect(data.tokenVersion).toBeUndefined();
  });
});
