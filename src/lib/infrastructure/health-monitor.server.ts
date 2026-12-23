// AI HOTEL OS — PHASE 6
// Platform Health, Service Probes & Graceful Shutdown Engine

export type ServiceType = 'WEB' | 'API' | 'WORKER' | 'POSTGRES' | 'CADDY' | 'OTEL_COLLECTOR';
export type NodeStatus = 'HEALTHY' | 'DEGRADED' | 'DRAINING' | 'OFFLINE';
export type ServiceStatus = 'STARTING' | 'HEALTHY' | 'UNHEALTHY' | 'DRAINING' | 'STOPPED';

export interface InfrastructureNode {
  id: string;
  hostname: string;
  ipAddress: string;
  role: 'PRIMARY' | 'STANDBY' | 'WORKER' | 'GATEWAY';
  cpuCores: number;
  memoryMb: number;
  diskTotalGb: number;
  diskFreeGb: number;
  status: NodeStatus;
  lastHeartbeat: string;
}

export interface ServiceInstance {
  id: string;
  nodeId: string;
  serviceType: ServiceType;
  version: string;
  port: number;
  status: ServiceStatus;
  uptimeSeconds: number;
  activeRequests: number;
  isDraining: boolean;
  lastHealthCheck: string;
}

export class HealthMonitorService {
  private static nodes: Map<string, InfrastructureNode> = new Map();
  private static services: Map<string, ServiceInstance> = new Map();

  static registerNode(node: InfrastructureNode): void {
    this.nodes.set(node.id, node);
  }

  static registerService(service: ServiceInstance): void {
    this.services.set(service.id, service);
  }

  /**
   * Liveness Probe: Checks if process is running and responding.
   */
  static evaluateLiveness(serviceId: string): { isAlive: boolean; status: ServiceStatus } {
    const s = this.services.get(serviceId);
    if (!s || s.status === 'STOPPED') {
      return { isAlive: false, status: 'STOPPED' };
    }
    return { isAlive: s.status !== 'UNHEALTHY', status: s.status };
  }

  /**
   * Readiness Probe: Checks if process is ready to receive network traffic.
   */
  static evaluateReadiness(serviceId: string): { isReady: boolean; reason?: string } {
    const s = this.services.get(serviceId);
    if (!s) return { isReady: false, reason: 'Service not found' };
    if (s.isDraining) return { isReady: false, reason: 'Service is draining traffic for maintenance/shutdown' };
    if (s.status !== 'HEALTHY') return { isReady: false, reason: `Service status is ${s.status}` };

    const node = this.nodes.get(s.nodeId);
    if (node && node.status !== 'HEALTHY') {
      return { isReady: false, reason: `Underlying node ${node.hostname} is ${node.status}` };
    }

    return { isReady: true };
  }

  /**
   * Initiates graceful shutdown: drains traffic over window without terminating active transactions.
   */
  static initiateGracefulDrain(serviceId: string): { started: boolean; activeRequestsRemaining: number } {
    const s = this.services.get(serviceId);
    if (!s) throw new Error('Service not found');

    s.isDraining = true;
    s.status = 'DRAINING';
    // Active requests are allowed to complete durably before process termination
    return { started: true, activeRequestsRemaining: s.activeRequests };
  }

  static completeDrain(serviceId: string): void {
    const s = this.services.get(serviceId);
    if (!s) return;
    s.activeRequests = 0;
    s.status = 'STOPPED';
  }

  static getSystemOverview(): {
    totalNodes: number;
    healthyNodes: number;
    servicesCount: Record<ServiceType, number>;
    overallStatus: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
  } {
    let healthyNodesCount = 0;
    for (const node of this.nodes.values()) {
      if (node.status === 'HEALTHY') healthyNodesCount++;
    }

    const counts: Record<ServiceType, number> = {
      WEB: 0,
      API: 0,
      WORKER: 0,
      POSTGRES: 0,
      CADDY: 0,
      OTEL_COLLECTOR: 0,
    };

    let hasUnhealthy = false;
    for (const s of this.services.values()) {
      counts[s.serviceType] = (counts[s.serviceType] || 0) + 1;
      if (s.status === 'UNHEALTHY' || s.status === 'STOPPED') {
        hasUnhealthy = true;
      }
    }

    let overall: 'HEALTHY' | 'DEGRADED' | 'CRITICAL' = 'HEALTHY';
    if (hasUnhealthy || healthyNodesCount < this.nodes.size) {
      overall = healthyNodesCount === 0 ? 'CRITICAL' : 'DEGRADED';
    }

    return {
      totalNodes: this.nodes.size,
      healthyNodes: healthyNodesCount,
      servicesCount: counts,
      overallStatus: overall,
    };
  }

  static listNodes(): InfrastructureNode[] {
    return Array.from(this.nodes.values());
  }

  static listServices(): ServiceInstance[] {
    return Array.from(this.services.values());
  }

  static reset(): void {
    this.nodes.clear();
    this.services.clear();
  }
}
