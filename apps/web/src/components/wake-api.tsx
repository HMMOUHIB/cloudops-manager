'use client';

import { useEffect, useState } from 'react';

export function WakeApi() {
  useEffect(() => {
    fetch('/api/wake').catch(() => undefined);
  }, []);
  return null;
}

/** Explains a long wait on the first sign-in instead of leaving a silent spinner. */
export function WaitingNote({ loading }: { loading: boolean }) {
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!loading) return setLong(false);
    const t = setTimeout(() => setLong(true), 4000);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <p role="status" className={long ? 'text-[13px] text-muted' : 'sr-only'}>
      {long ? 'The server is waking up. The first sign-in can take a minute.' : ''}
    </p>
  );
}
