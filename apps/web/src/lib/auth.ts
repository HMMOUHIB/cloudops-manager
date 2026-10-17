'use client';

import useSWR from 'swr';
import { fetcher } from './api';
import type { Role, User } from './types';

export function useMe() {
  const { data, error, isLoading } = useSWR<User>('/auth/me', fetcher, { revalidateOnFocus: false });
  return { user: data, error, isLoading };
}

/** UI-level mirror of the backend policy: it only hides controls, the API still enforces every rule. */
export const canWrite = (role?: Role) => role === 'ADMIN' || role === 'DEVOPS';
export const isAdmin = (role?: Role) => role === 'ADMIN';
