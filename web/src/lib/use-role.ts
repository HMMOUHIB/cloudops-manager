'use client';

import useSWR from 'swr';

interface Session {
  email: string;
  role: string;
}

const load = async (url: string): Promise<Session | null> => (await fetch(url)).json();

// Only used to hide buttons: the API checks the role again on every request.
export function useRole() {
  const { data } = useSWR('/api/session', load);
  return {
    email: data?.email,
    role: data?.role,
    isAdmin: data?.role === 'ADMIN',
    canWrite: data?.role === 'ADMIN' || data?.role === 'DEVOPS',
  };
}
