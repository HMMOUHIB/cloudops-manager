import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiExtension } from '@nestjs/swagger';
import type { Role } from '../../generated/prisma/client.js';

export const ROLES_KEY = 'roles';
/**
 * Restrict a route to the listed roles (no decorator = any authenticated user).
 * The roles are also published in the OpenAPI document (x-roles) so docs/API_ENDPOINTS.md is generated, not hand-written.
 */
export const Roles = (...roles: Role[]) => applyDecorators(SetMetadata(ROLES_KEY, roles), ApiExtension('x-roles', roles));
