import { NextResponse } from 'next/server';
import { API_URL } from '@/lib/env';

export const maxDuration = 60;

/**
 * Free hosting puts the API to sleep when nobody uses it, and the first request then waits up to a minute.
 * The public pages call this as soon as they open, so the API is usually awake by the time someone signs in.
 */
export async function GET() {
  const ok = await fetch(`${API_URL}/api/health`, { cache: 'no-store', signal: AbortSignal.timeout(55_000) }).then(
    (r) => r.ok,
    () => false,
  );
  return NextResponse.json({ ok }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
