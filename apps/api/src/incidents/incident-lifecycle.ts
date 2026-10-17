import type { IncidentStatus } from '../generated/prisma/client.js';

/**
 * Incident lifecycle:
 *   OPEN -> INVESTIGATING -> RESOLVED -> CLOSED
 * with shortcuts (OPEN -> RESOLVED) and reopening (INVESTIGATING -> OPEN, RESOLVED -> INVESTIGATING).
 * CLOSED is final.
 */
export const TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  OPEN: ['INVESTIGATING', 'RESOLVED'],
  INVESTIGATING: ['OPEN', 'RESOLVED'],
  RESOLVED: ['INVESTIGATING', 'CLOSED'],
  CLOSED: [],
};

export const canTransition = (from: IncidentStatus, to: IncidentStatus) => TRANSITIONS[from].includes(to);
