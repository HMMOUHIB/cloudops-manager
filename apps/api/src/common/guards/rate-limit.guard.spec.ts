import { HttpException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimitGuard } from './rate-limit.guard.js';

function build(meta: { limit?: number; skip?: boolean } = {}) {
  const reflector = {
    getAllAndOverride: (key: string) => (key === 'skipRateLimit' ? meta.skip : meta.limit ? { limit: meta.limit, ttlMs: 60_000 } : undefined),
  } as unknown as Reflector;
  const guard = new RateLimitGuard(reflector);
  const headers: Record<string, unknown> = {};
  const ctx = (ip: string, email?: string) =>
    ({
      getHandler: () => function login() {},
      getClass: () => class AuthController {},
      switchToHttp: () => ({
        getRequest: () => ({ ip, body: { email } }),
        getResponse: () => ({ setHeader: (k: string, v: unknown) => (headers[k] = v) }),
      }),
    }) as never;
  return { guard, ctx, headers };
}

describe('RateLimitGuard', () => {
  it('allows up to the limit then answers 429 with Retry-After', () => {
    const { guard, ctx, headers } = build({ limit: 3 });
    for (let i = 0; i < 3; i++) expect(guard.canActivate(ctx('1.1.1.1', `u${i}@x.io`))).toBe(true);
    expect(() => guard.canActivate(ctx('1.1.1.1', 'u9@x.io'))).toThrow(HttpException);
    expect(headers['Retry-After']).toBeGreaterThan(0);
  });

  it('counts per IP: another client is not affected', () => {
    const { guard, ctx } = build({ limit: 1 });
    guard.canActivate(ctx('1.1.1.1', 'a@x.io'));
    expect(() => guard.canActivate(ctx('1.1.1.1', 'b@x.io'))).toThrow();
    expect(guard.canActivate(ctx('2.2.2.2', 'c@x.io'))).toBe(true);
  });

  it('counts per email too, so rotating IPs does not help against one account', () => {
    const { guard, ctx } = build({ limit: 2 });
    guard.canActivate(ctx('1.1.1.1', 'victim@x.io'));
    guard.canActivate(ctx('2.2.2.2', 'victim@x.io'));
    expect(() => guard.canActivate(ctx('3.3.3.3', 'VICTIM@x.io'))).toThrow();
  });

  it('can be skipped (health checks)', () => {
    const { guard, ctx } = build({ skip: true, limit: 1 });
    for (let i = 0; i < 10; i++) expect(guard.canActivate(ctx('1.1.1.1'))).toBe(true);
  });
});
