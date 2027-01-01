import { applyDecorators, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';
import type { PageQueryDto } from './dto/page-query.dto.js';

export interface Page<T> {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export const skipTake = (q: PageQueryDto) => ({ skip: (q.page - 1) * q.limit, take: q.limit });

export function toPage<T>(items: T[], total: number, q: PageQueryDto): Page<T> {
  return { items, meta: { page: q.page, limit: q.limit, total, totalPages: Math.max(1, Math.ceil(total / q.limit)) } };
}

/** Builds a safe orderBy from a whitelist: unknown sort fields silently fall back to the default. */
export function orderBy<K extends string>(q: PageQueryDto, allowed: readonly K[], fallback: K) {
  const field = allowed.includes(q.sortBy as K) ? (q.sortBy as K) : fallback;
  return { [field]: q.order } as Record<K, 'asc' | 'desc'>;
}

/** Swagger: documents a paginated response { items: Model[], meta }. */
export const ApiPaginatedResponse = <M extends Type<unknown>>(model: M) =>
  applyDecorators(
    ApiExtraModels(model),
    ApiOkResponse({
      schema: {
        properties: {
          items: { type: 'array', items: { $ref: getSchemaPath(model) } },
          meta: {
            type: 'object',
            properties: {
              page: { type: 'number', example: 1 },
              limit: { type: 'number', example: 20 },
              total: { type: 'number', example: 42 },
              totalPages: { type: 'number', example: 3 },
            },
          },
        },
      },
    }),
  );
