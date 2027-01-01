import { Param, ParseUUIDPipe } from '@nestjs/common';

/** Route parameter that must be a UUID (rejects malformed ids with 400 before touching the database). */
export const IdParam = (name = 'id') => Param(name, new ParseUUIDPipe());
