import { humanize } from './format';

export const enumOptions = (values: readonly string[]) => values.map((value) => ({ value, label: humanize(value) }));

export const PROJECT_STATUS = enumOptions(['ACTIVE', 'PAUSED', 'ARCHIVED']);
export const ENV_TYPE = enumOptions(['DEVELOPMENT', 'STAGING', 'PRODUCTION']);
export const PROVIDER = [
  { value: 'AWS', label: 'AWS' },
  { value: 'AZURE', label: 'Azure' },
  { value: 'GCP', label: 'Google Cloud' },
  { value: 'OVH', label: 'OVH' },
  { value: 'HETZNER', label: 'Hetzner' },
  { value: 'DIGITALOCEAN', label: 'DigitalOcean' },
  { value: 'ON_PREMISE', label: 'On-premise' },
];
export const SERVER_STATUS = enumOptions(['HEALTHY', 'WARNING', 'CRITICAL', 'OFFLINE', 'MAINTENANCE']);
export const SIM_PROFILE = [
  { value: 'NORMAL', label: 'Normal load' },
  { value: 'HIGH_CPU', label: 'High CPU (about 90%)' },
  { value: 'MEMORY_LEAK', label: 'Memory leak (grows over 2 h)' },
  { value: 'FLAKY', label: 'Flaky (down 4 min every hour)' },
  { value: 'DOWN', label: 'Down' },
];
export const APP_STATUS = enumOptions(['RUNNING', 'STOPPED', 'DEPLOYING', 'FAILED']);
export const SEVERITY = enumOptions(['INFO', 'WARNING', 'CRITICAL']);
export const ALERT_STATUS = enumOptions(['OPEN', 'ACKNOWLEDGED', 'RESOLVED']);
export const INCIDENT_STATUS = enumOptions(['OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED']);
export const METRIC = [
  { value: 'CPU_USAGE', label: 'CPU usage' },
  { value: 'MEMORY_USAGE', label: 'Memory usage' },
  { value: 'STORAGE_USAGE', label: 'Storage usage' },
  { value: 'AVAILABILITY', label: 'Availability (100 = up, 0 = down)' },
];
export const ROLE = enumOptions(['ADMIN', 'DEVOPS', 'VIEWER']);

/** Incident lifecycle, mirrored from the API (the API remains the authority and answers 409 otherwise). */
export const INCIDENT_NEXT: Record<string, string[]> = {
  OPEN: ['INVESTIGATING', 'RESOLVED'],
  INVESTIGATING: ['OPEN', 'RESOLVED'],
  RESOLVED: ['INVESTIGATING', 'CLOSED'],
  CLOSED: [],
};
