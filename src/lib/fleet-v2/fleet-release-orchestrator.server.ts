/**
 * Phase 16 V2: Fleet Release Orchestrator & Canary Rings
 * Coordinates Phase 15 certified software releases across property cohorts and deployment rings.
 */

export type DeploymentRing =
  | 'INTERNAL'
  | 'SYNTHETIC_HOTELS'
  | 'AUTHORIZED_PILOT'
  | 'LIMITED_PROPERTIES'
  | 'REGIONAL_PROPERTIES'
  | 'APPROVED_ENTERPRISE_FLEET';

export interface FleetReleaseCohort {
  releaseId: string;
  artifactDigest: string;
  targetRing: DeploymentRing;
  propertyIds: string[];
  isPaused: boolean;
  pauseReason?: string;
  approvedPhase15GateToken: string;
  createdAt: string;
}

class FleetReleaseOrchestrator {
  private cohorts = new Map<string, FleetReleaseCohort>();

  public createReleaseCohort(params: {
    releaseId: string;
    artifactDigest: string;
    targetRing: DeploymentRing;
    propertyIds: string[];
    phase15GateToken: string;
  }): FleetReleaseCohort {
    if (!params.artifactDigest || !params.artifactDigest.startsWith('sha256:')) {
      throw new Error(`Release Error: Artifact digest must be a valid SHA-256 hash`);
    }

    if (!params.phase15GateToken || !params.phase15GateToken.startsWith('P15_TOKEN_')) {
      throw new Error(`Release Gate Violation: Software release requires verified Phase 15 Assurance Gate token`);
    }

    const cohort: FleetReleaseCohort = {
      releaseId: params.releaseId,
      artifactDigest: params.artifactDigest,
      targetRing: params.targetRing,
      propertyIds: params.propertyIds,
      isPaused: false,
      approvedPhase15GateToken: params.phase15GateToken,
      createdAt: new Date().toISOString(),
    };

    this.cohorts.set(params.releaseId, cohort);
    return cohort;
  }

  public pauseRollout(releaseId: string, reason: string): FleetReleaseCohort {
    const cohort = this.cohorts.get(releaseId);
    if (!cohort) {
      throw new Error(`Release cohort ${releaseId} not found`);
    }
    cohort.isPaused = true;
    cohort.pauseReason = reason;
    return cohort;
  }

  public getCohort(releaseId: string): FleetReleaseCohort | null {
    return this.cohorts.get(releaseId) || null;
  }

  public reset(): void {
    this.cohorts.clear();
  }
}

export const fleetReleaseOrchestrator = new FleetReleaseOrchestrator();
