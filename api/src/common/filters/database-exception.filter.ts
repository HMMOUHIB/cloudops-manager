import { ArgumentsHost, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

const UNIQUE_VIOLATION = '23505';

// NestJS already turns HttpException into JSON. This filter adds the PostgreSQL errors:
// a duplicate becomes a 409, the others stay a 500 without any SQL detail.
@Catch(QueryFailedError)
export class DatabaseExceptionFilter extends BaseExceptionFilter {
  catch(exception: QueryFailedError<Error & { code?: string }>, host: ArgumentsHost) {
    const isDuplicate = exception.driverError.code === UNIQUE_VIOLATION;
    super.catch(isDuplicate ? new ConflictException('This value is already used') : exception, host);
  }
}
