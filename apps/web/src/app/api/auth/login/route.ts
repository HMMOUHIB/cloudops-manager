import type { NextRequest } from 'next/server';
import { openSession } from '@/lib/session';

export const POST = (request: NextRequest) => openSession(request, 'login');
