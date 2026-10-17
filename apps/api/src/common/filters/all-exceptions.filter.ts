import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
  errors?: string[];
}

/** Maps known Prisma errors to HTTP errors; anything unexpected becomes a generic 500 (no internals leaked). */
export function mapException(exception: unknown): ErrorBody {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const res = exception.getResponse();
    if (typeof res === 'string') return { statusCode: status, error: HttpStatus[status] ?? 'Error', message: res };
    const body = res as { message?: string | string[]; error?: string };
    const messages = Array.isArray(body.message) ? body.message : undefined;
    return {
      statusCode: status,
      error: body.error ?? HttpStatus[status] ?? 'Error',
      message: messages ? 'Validation failed' : ((body.message as string) ?? exception.message),
      ...(messages ? { errors: messages } : {}),
    };
  }
  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    switch (exception.code) {
      case 'P2002':
        return { statusCode: 409, error: 'Conflict', message: 'A resource with the same unique value already exists' };
      case 'P2025':
        return { statusCode: 404, error: 'Not Found', message: 'Resource not found' };
      case 'P2003':
        return {
          statusCode: 409,
          error: 'Conflict',
          message: 'The operation violates a relation with another resource',
        };
    }
  }
  return { statusCode: 500, error: 'Internal Server Error', message: 'Internal server error' };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const body = mapException(exception);
    if (body.statusCode >= 500) {
      this.logger.error(
        `${req.method} ${req.path} -> ${body.statusCode}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    res.status(body.statusCode).json({ ...body, path: req.path, timestamp: new Date().toISOString() });
  }
}
