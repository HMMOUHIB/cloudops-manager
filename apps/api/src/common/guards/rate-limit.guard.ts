import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export interface RateLimitOptions {
  limit: number;
  ttlMs: number;
}

export const RATE_LIMIT_KEY = 'rateLimit';
export const SKIP_RATE_LIMIT_KEY = 'skipRateLimit';
/** Stricter limit for a route (e.g. login), counted per client IP and per submitted email. */
export const RateLimit = (limit: number, ttlMs = 60_000) => SetMetadata(RATE_LIMIT_KEY, { limit, ttlMs });
export const SkipRateLimit = () => SetMetadata(SKIP_RATE_LIMIT_KEY, true);

/**
 * Fixed-window, in-memory rate limiter. Every route has a generous global budget per IP
 * (RATE_LIMIT per minute); routes decorated with @RateLimit get their own, stricter budget.
 * Limitation (documented): counters live in the process, so run a single API replica
 * or move the counters to Redis when scaling out.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly windows = new Map<string, { count: number; resetAt: number }>();
  private readonly globalLimit = Number(process.env.RATE_LIMIT ?? 300);

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(SKIP_RATE_LIMIT_KEY, targets)) return true;
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const route = `${context.getClass().name}.${context.getHandler().name}`;
    const specific = this.reflector.getAllAndOverride<RateLimitOptions | undefined>(RATE_LIMIT_KEY, targets);

    const checks: [string, RateLimitOptions][] = [[`global:${req.ip}`, { limit: this.globalLimit, ttlMs: 60_000 }]];
    if (specific) {
      checks.push([`${route}:ip:${req.ip}`, specific]);
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : undefined;
      if (email) checks.push([`${route}:email:${email}`, specific]);
    }
    const now = Date.now();
    this.prune(now);
    for (const [key, opts] of checks) {
      const w = this.windows.get(key);
      if (!w || w.resetAt <= now) {
        this.windows.set(key, { count: 1, resetAt: now + opts.ttlMs });
      } else if (++w.count > opts.limit) {
        res.setHeader('Retry-After', Math.ceil((w.resetAt - now) / 1000));
        throw new HttpException('Too many requests, please retry later', HttpStatus.TOO_MANY_REQUESTS);
      }
    }
    return true;
  }

  private prune(now: number) {
    if (this.windows.size < 5000) return;
    for (const [key, w] of this.windows) if (w.resetAt <= now) this.windows.delete(key);
  }
}
