import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '../types.js';

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});
