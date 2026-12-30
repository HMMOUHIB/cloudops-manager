import type { NextRequest } from 'next/server';
import { openSession } from '@/lib/session';

// the API may have to wake up first, see /api/wake
export const maxDuration = 60;

/** Always creates a VIEWER; the API answers 403 when ALLOW_REGISTRATION is off. */
export const POST = (request: NextRequest) => openSession(request, 'register');
