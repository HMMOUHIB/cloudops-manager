export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
}

export interface Environment {
  id: string;
  name: string;
  type: string;
  project: Project;
}

export interface Server {
  id: string;
  name: string;
  provider: string;
  region: string;
  cpuCores: number;
  ramGb: number;
  storageGb: number;
  ipAddress: string;
  status: string;
  environment: Environment;
}

export interface Application {
  id: string;
  name: string;
  version: string;
  status: string;
  server: Server;
}

export interface User {
  id: string;
  email: string;
  role: string;
}

export interface Team {
  id: string;
  name: string;
  members: User[];
  projects: Project[];
}

export interface AlertRule {
  id: string;
  name: string;
  metric: string;
  threshold: number;
  severity: string;
  enabled: boolean;
}

export interface Alert {
  id: string;
  message: string;
  server: Server;
  rule: AlertRule;
  createdAt: string;
  resolvedAt: string | null;
}

export interface Incident {
  id: string;
  title: string;
  status: string;
  server: Server;
  createdAt: string;
  resolvedAt: string | null;
}

export interface Metric {
  id: string;
  cpu: number;
  memory: number;
  available: boolean;
  createdAt: string;
}

export interface MetricHistory {
  items: Metric[];
  averageCpu: number | null;
  averageMemory: number | null;
  availability: number | null;
}

export interface Dashboard {
  projects: number;
  servers: number;
  applications: number;
  runningApplications: number;
  openAlerts: number;
  criticalAlerts: number;
  activeIncidents: number;
  serversByStatus: Record<string, number>;
  availability: number | null;
  averageCpu: number | null;
  averageMemory: number | null;
  latestAlerts: Alert[];
}
