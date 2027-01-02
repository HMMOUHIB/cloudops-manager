import type { NextRequest } from 'next/server';
import { openSession } from '@/lib/open-session';

export const POST = (request: NextRequest) => openSession(request, 'register');
