import { ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';

const SECRET = 'unit-test-secret-unit-test-secret-1234';

function setup(opts: { allowRegistration?: string } = {}) {
  const users = new Map<string, any>();
  const prisma = {
    user: {
      findUnique: async ({ where }: any) => [...users.values()].find((u) => u.id === where.id || u.email === where.email) ?? null,
      findUniqueOrThrow: async ({ where }: any) => {
        const u = [...users.values()].find((x) => x.id === where.id);
        if (!u) throw new Error('missing');
        const { passwordHash: _p, tokenVersion: _t, ...safe } = u;
        return safe;
      },
      create: async ({ data }: any) => {
        const u = { id: `id-${users.size + 1}`, isActive: true, tokenVersion: 0, ...data };
        users.set(u.id, u);
        return u;
      },
      update: async ({ where, data }: any) => {
        const u = users.get(where.id);
        if (data.tokenVersion?.increment) u.tokenVersion += data.tokenVersion.increment;
        return u;
      },
    },
  };
  const config = { get: (k: string, d?: string) => (k === 'ALLOW_REGISTRATION' ? (opts.allowRegistration ?? d) : d) };
  const jwt = new JwtService({ secret: SECRET, signOptions: { expiresIn: '1h' } });
  const service = new AuthService(prisma as never, jwt, config as never);
  return { service, users, jwt };
}

describe('AuthService', () => {
  it('logs in with valid credentials and returns a JWT without the password hash', async () => {
    const { service, users, jwt } = setup();
    users.set('u1', {
      id: 'u1',
      email: 'a@b.io',
      name: 'A',
      role: 'ADMIN',
      isActive: true,
      tokenVersion: 0,
      passwordHash: await bcrypt.hash('Secret123', 4),
    });
    const res = await service.login({ email: 'a@b.io', password: 'Secret123' });
    expect(res.expiresIn).toBe(3600);
    expect(res.user).not.toHaveProperty('passwordHash');
    const payload = await jwt.verifyAsync(res.accessToken);
    expect(payload).toMatchObject({ sub: 'u1', role: 'ADMIN', tv: 0 });
  });

  it('rejects a wrong password, an unknown email and an inactive account with the same error', async () => {
    const { service, users } = setup();
    users.set('u1', { id: 'u1', email: 'a@b.io', role: 'VIEWER', isActive: true, tokenVersion: 0, passwordHash: await bcrypt.hash('Secret123', 4) });
    users.set('u2', { id: 'u2', email: 'off@b.io', role: 'VIEWER', isActive: false, tokenVersion: 0, passwordHash: await bcrypt.hash('Secret123', 4) });
    const messages = [];
    for (const dto of [
      { email: 'a@b.io', password: 'wrong-password' },
      { email: 'nobody@b.io', password: 'Secret123' },
      { email: 'off@b.io', password: 'Secret123' },
    ]) {
      const err = await service.login(dto).catch((e) => e);
      expect(err).toBeInstanceOf(UnauthorizedException);
      messages.push(err.message);
    }
    expect(new Set(messages).size).toBe(1);
  });

  it('self-registration always creates a VIEWER and stores a hash, never the password', async () => {
    const { service, users } = setup();
    await service.register({ name: 'New', email: 'new@b.io', password: 'Secret123' });
    const created = [...users.values()][0];
    expect(created.role).toBe('VIEWER');
    expect(created.passwordHash).not.toBe('Secret123');
    expect(await bcrypt.compare('Secret123', created.passwordHash)).toBe(true);
  });

  it('refuses duplicate emails and honours ALLOW_REGISTRATION=false', async () => {
    const { service } = setup();
    await service.register({ name: 'New', email: 'new@b.io', password: 'Secret123' });
    await expect(service.register({ name: 'Dup', email: 'new@b.io', password: 'Secret123' })).rejects.toBeInstanceOf(ConflictException);
    const closed = setup({ allowRegistration: 'false' });
    await expect(closed.service.register({ name: 'X', email: 'x@b.io', password: 'Secret123' })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('logout bumps tokenVersion so earlier tokens become invalid', async () => {
    const { service, users } = setup();
    users.set('u1', { id: 'u1', email: 'a@b.io', role: 'VIEWER', isActive: true, tokenVersion: 0, passwordHash: 'x' });
    await service.logout({ id: 'u1', email: 'a@b.io', name: 'A', role: 'VIEWER' });
    expect(users.get('u1').tokenVersion).toBe(1);
  });
});
