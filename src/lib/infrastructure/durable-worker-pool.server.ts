// AI HOTEL OS — PHASE 6
// Durable Worker Pool, Heartbeat Leases & Dead-Letter Queue Engine

export interface DurableJob<T = any> {
  id: string;
  queueName: string;
  propertyId: string;
  payload: T;
  idempotencyToken: string;
  leaseWorkerId?: string;
  leaseExpiresAt?: string;
  attempts: number;
  maxAttempts: number;
  status: 'PENDING' | 'LEASED' | 'COMPLETED' | 'FAILED' | 'DEAD_LETTER';
  lastError?: string;
  createdAt: string;
  completedAt?: string;
}

export interface WorkerInstanceHealth {
  workerId: string;
  concurrency: number;
  activeLeasesCount: number;
  lastHeartbeat: string;
  isAlive: boolean;
}

export class DurableWorkerPoolService {
  private static jobs: Map<string, DurableJob> = new Map();
  private static workers: Map<string, WorkerInstanceHealth> = new Map();
  private static processedTokens: Set<string> = new Set(); // idempotency registry

  static registerWorker(workerId: string, concurrency = 10): void {
    this.workers.set(workerId, {
      workerId,
      concurrency,
      activeLeasesCount: 0,
      lastHeartbeat: new Date().toISOString(),
      isAlive: true,
    });
  }

  static recordHeartbeat(workerId: string): void {
    const w = this.workers.get(workerId);
    if (w) {
      w.lastHeartbeat = new Date().toISOString();
      w.isAlive = true;
    }
  }

  static enqueueJob<T = any>(params: {
    queueName: string;
    propertyId: string;
    payload: T;
    idempotencyToken: string;
    maxAttempts?: number;
  }): DurableJob<T> {
    const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const job: DurableJob<T> = {
      id,
      queueName: params.queueName,
      propertyId: params.propertyId,
      payload: params.payload,
      idempotencyToken: params.idempotencyToken,
      attempts: 0,
      maxAttempts: params.maxAttempts ?? 3,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    this.jobs.set(id, job);
    return job;
  }

  /**
   * Acquires a lease on the next available pending or expired job.
   */
  static acquireJobLease(workerId: string, leaseDurationSeconds = 30): DurableJob | null {
    const worker = this.workers.get(workerId);
    if (!worker || !worker.isAlive) return null;

    const now = new Date();

    for (const job of this.jobs.values()) {
      const isExpiredLease = job.status === 'LEASED' && job.leaseExpiresAt && new Date(job.leaseExpiresAt) < now;

      if (job.status === 'PENDING' || isExpiredLease) {
        job.status = 'LEASED';
        job.leaseWorkerId = workerId;
        job.attempts++;
        job.leaseExpiresAt = new Date(now.getTime() + leaseDurationSeconds * 1000).toISOString();

        worker.activeLeasesCount++;
        return job;
      }
    }
    return null;
  }

  /**
   * Completes a job idempotently.
   */
  static completeJob(jobId: string, workerId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.leaseWorkerId !== workerId) return false;

    // Idempotency check: if token was already processed, complete without re-executing side-effects
    if (this.processedTokens.has(job.idempotencyToken)) {
      job.status = 'COMPLETED';
      job.completedAt = new Date().toISOString();
      return true;
    }

    this.processedTokens.add(job.idempotencyToken);
    job.status = 'COMPLETED';
    job.completedAt = new Date().toISOString();

    const worker = this.workers.get(workerId);
    if (worker && worker.activeLeasesCount > 0) {
      worker.activeLeasesCount--;
    }
    return true;
  }

  /**
   * Fails a job attempt; moves to DEAD_LETTER if max attempts exceeded.
   */
  static failJob(jobId: string, error: string): DurableJob {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Job not found');

    job.lastError = error;
    if (job.attempts >= job.maxAttempts) {
      job.status = 'DEAD_LETTER';
    } else {
      job.status = 'PENDING';
      job.leaseWorkerId = undefined;
      job.leaseExpiresAt = undefined;
    }

    if (job.leaseWorkerId) {
      const worker = this.workers.get(job.leaseWorkerId);
      if (worker && worker.activeLeasesCount > 0) {
        worker.activeLeasesCount--;
      }
    }
    return job;
  }

  /**
   * Safe replay from dead-letter queue.
   */
  static replayDeadLetter(jobId: string): DurableJob {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('Job not found');
    job.status = 'PENDING';
    job.attempts = 0;
    job.lastError = undefined;
    job.leaseWorkerId = undefined;
    job.leaseExpiresAt = undefined;
    return job;
  }

  /**
   * Scans and releases expired leases when worker crashes.
   */
  static releaseOrphanedLeases(): number {
    const now = new Date();
    let releasedCount = 0;

    for (const job of this.jobs.values()) {
      if (job.status === 'LEASED' && job.leaseExpiresAt && new Date(job.leaseExpiresAt) < now) {
        job.status = 'PENDING';
        job.leaseWorkerId = undefined;
        job.leaseExpiresAt = undefined;
        releasedCount++;
      }
    }
    return releasedCount;
  }

  static getQueueDepth(): { pending: number; leased: number; completed: number; deadLetter: number } {
    const depth = { pending: 0, leased: 0, completed: 0, deadLetter: 0 };
    for (const j of this.jobs.values()) {
      if (j.status === 'PENDING') depth.pending++;
      else if (j.status === 'LEASED') depth.leased++;
      else if (j.status === 'COMPLETED') depth.completed++;
      else if (j.status === 'DEAD_LETTER') depth.deadLetter++;
    }
    return depth;
  }

  static reset(): void {
    this.jobs.clear();
    this.workers.clear();
    this.processedTokens.clear();
  }
}
