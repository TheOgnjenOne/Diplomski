/** Health-check contract shared by the API and the web client. */

export type ServiceState = 'ok' | 'degraded' | 'down';
export type DependencyState = 'up' | 'down';

export interface HealthStatus {
  status: ServiceState;
  service: string;
  version: string;
  timestamp: string;
  uptimeSeconds: number;
  database: DependencyState;
}
