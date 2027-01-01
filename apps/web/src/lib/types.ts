// Explicit types for the data returned by the CloudOps API (see docs/API_ENDPOINTS.md).
export type Role = 'ADMIN' | 'DEVOPS' | 'VIEWER';
export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';
export type ServerStatus = 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'OFFLINE' | 'MAINTENANCE';
export type ProjectStatus = 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
export type EnvironmentType = 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';
export type ApplicationStatus = 'RUNNING' | 'STOPPED' | 'DEPLOYING' | 'FAILED';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type IncidentStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED';
export type AlertMetric = 'CPU_USAGE' | 'MEMORY_USAGE' | 'STORAGE_USAGE' | 'AVAILABILITY';
export type SimulationProfile = 'NORMAL' | 'HIGH_CPU' | 'MEMORY_LEAK' | 'FLAKY' | 'DOWN';
export type CloudProvider = 'AWS' | 'AZURE' | 'GCP' | 'OVH' | 'HETZNER' | 'DIGITALOCEAN' | 'ON_PREMISE';
export type RangeKey = '1h' | '6h' | '24h' | '7d';

export interface Page<T> {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Ref {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  _count: { memberships: number; projects: number };
  memberships?: {
    id: string;
    userId: string;
    role: 'LEAD' | 'MEMBER';
    joinedAt: string;
    user: { id: string; name: string; email: string; role: Role };
  }[];
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  teamId: string | null;
  team: Ref | null;
  createdAt: string;
  _count: { environments: number; assignments: number };
  environments?: { id: string; name: string; type: EnvironmentType; _count: { servers: number } }[];
  assignments?: { id: string; userId: string; assignedAt: string; user: { id: string; name: string; email: string; role: Role } }[];
}

export interface Environment {
  id: string;
  projectId: string;
  name: string;
  type: EnvironmentType;
  description: string | null;
  project: Ref;
  _count: { servers: number };
}

export interface LatestMetric {
  cpuUsage: number;
  memoryUsage: number;
  storageUsage: number;
  isAvailable: boolean;
  responseTimeMs: number | null;
  recordedAt: string;
  source?: string;
}

export interface Server {
  id: string;
  environmentId: string;
  name: string;
  provider: CloudProvider;
  region: string;
  cpuCores: number;
  ramMb: number;
  storageGb: number;
  ipAddress: string;
  status: ServerStatus;
  simulationProfile: SimulationProfile;
  createdAt: string;
  environment: { id: string; name: string; type: EnvironmentType; project: Ref };
  _count: { applications: number };
  latestMetric: LatestMetric | null;
}

export interface Application {
  id: string;
  serverId: string;
  name: string;
  version: string;
  status: ApplicationStatus;
  port: number | null;
  createdAt: string;
  updatedAt: string;
  server: { id: string; name: string; environment: { id: string; name: string; type: EnvironmentType; project: Ref } };
}

export interface AlertRule {
  id: string;
  name: string;
  projectId: string;
  serverId: string | null;
  metric: AlertMetric;
  comparison: 'GT' | 'LT';
  threshold: number;
  severity: Severity;
  enabled: boolean;
  project: Ref;
  server: Ref | null;
}

export interface Alert {
  id: string;
  ruleId: string;
  serverId: string;
  incidentId: string | null;
  severity: Severity;
  status: AlertStatus;
  message: string;
  value: number;
  triggeredAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  rule: { id: string; name: string; metric: AlertMetric; comparison: string; threshold: number };
  server: { id: string; name: string; environment: { name: string; project: Ref } };
  acknowledgedBy: Ref | null;
}

export interface IncidentEvent {
  id: string;
  type: 'CREATED' | 'STATUS_CHANGED' | 'COMMENT' | 'ALERT_LINKED';
  message: string;
  createdAt: string;
  author: Ref | null;
}

export interface Incident {
  id: string;
  title: string;
  description: string | null;
  severity: Severity;
  status: IncidentStatus;
  projectId: string;
  serverId: string | null;
  startedAt: string;
  resolvedAt: string | null;
  project: Ref;
  server: Ref | null;
  assignee: Ref | null;
  reporter: Ref | null;
  _count: { alerts: number };
  events?: IncidentEvent[];
  alerts?: { id: string; severity: Severity; status: AlertStatus; message: string; triggeredAt: string }[];
}

export interface MetricPoint {
  time: string;
  cpu: number | null;
  memory: number | null;
  storage: number | null;
  availability: number | null;
  responseTimeMs: number | null;
}

export interface MetricHistory {
  serverId: string;
  range: RangeKey;
  bucketSeconds: number;
  source: string;
  points: MetricPoint[];
}

export interface OverviewEntry {
  serverId: string;
  name: string;
  status: ServerStatus;
  environment: string;
  project: string;
  latest: LatestMetric | null;
  availability24h: number | null;
}

export interface DashboardSummary {
  range: RangeKey;
  projects: { total: number; active: number };
  servers: { total: number; healthy: number; warning: number; critical: number; offline: number; maintenance: number };
  applications: { total: number; running: number; stopped: number; deploying: number; failed: number };
  alerts: { active: number; bySeverity: Record<Severity, number>; affectedServers: number };
  incidents: { open: number };
  availability: number | null;
  avgCpu: number | null;
  avgMemory: number | null;
  metricsSource: string;
}

export interface Trends {
  range: RangeKey;
  bucketSeconds: number;
  serverCount: number;
  source: string;
  points: MetricPoint[];
}

export interface Fleet {
  range: RangeKey;
  bucketSeconds: number;
  servers: {
    serverId: string;
    name: string;
    status: ServerStatus;
    environment: string;
    project: Ref;
    availability: number | null;
    strip: { time: string; availability: number | null; cpu: number | null }[];
  }[];
}

export interface Activity {
  id: string;
  action: string;
  summary: string;
  createdAt: string;
  actor: Ref | null;
}
