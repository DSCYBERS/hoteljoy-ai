// AI HOTEL OS — PHASE 6
// CI/CD Release Pipeline, Expand-and-Contract Migration Guard & Rollback Engine

export type PipelineStage =
  | 'SOURCE_CHECK'
  | 'FORMAT_LINT'
  | 'TYPECHECK'
  | 'UNIT_TEST'
  | 'SECURITY_SCAN'
  | 'CONTAINER_SCAN'
  | 'STAGING_DEPLOY'
  | 'MIGRATION_CHECK'
  | 'PRODUCTION_APPROVAL'
  | 'GUARDED_DEPLOY';

export interface DeploymentReleaseRecord {
  id: string;
  version: string;
  commitHash: string;
  stagesCompleted: PipelineStage[];
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'DEPLOYING' | 'ACTIVE' | 'ROLLED_BACK';
  approvedBy?: string;
  deployedAt?: string;
  rolledBackAt?: string;
}

export class CicdReleaseGuardService {
  private static releases: Map<string, DeploymentReleaseRecord> = new Map();

  static createRelease(params: {
    version: string;
    commitHash: string;
  }): DeploymentReleaseRecord {
    const id = `rel_${params.version.replace(/\./g, '_')}`;
    const release: DeploymentReleaseRecord = {
      id,
      version: params.version,
      commitHash: params.commitHash,
      stagesCompleted: ['SOURCE_CHECK', 'FORMAT_LINT', 'TYPECHECK', 'UNIT_TEST', 'SECURITY_SCAN'],
      status: 'PENDING_APPROVAL',
    };
    this.releases.set(id, release);
    return release;
  }

  /**
   * Expand-and-Contract Migration Safety Guard.
   * Invariant: Destructive SQL operations (DROP TABLE, DROP COLUMN) are strictly blocked on production rollbacks.
   */
  static validateMigrationSafety(sqlStatements: string[]): { isSafe: boolean; violationReason?: string } {
    const destructiveRegex = /\b(DROP\s+TABLE|DROP\s+COLUMN|TRUNCATE\s+TABLE)\b/i;
    for (const sql of sqlStatements) {
      if (destructiveRegex.test(sql)) {
        return {
          isSafe: false,
          violationReason: `Destructive Migration Rejection: Statement '${sql.trim()}' violates expand-and-contract policy. Data-destroying operations are prohibited on production.`,
        };
      }
    }
    return { isSafe: true };
  }

  static approveRelease(releaseId: string, supervisorUserId: string): DeploymentReleaseRecord {
    const rel = this.releases.get(releaseId);
    if (!rel) throw new Error('Release not found');

    rel.status = 'ACTIVE';
    rel.approvedBy = supervisorUserId;
    rel.deployedAt = new Date().toISOString();
    return rel;
  }

  /**
   * Executes safe application rollback without destroying database records.
   */
  static rollbackRelease(releaseId: string): DeploymentReleaseRecord {
    const rel = this.releases.get(releaseId);
    if (!rel) throw new Error('Release not found');

    rel.status = 'ROLLED_BACK';
    rel.rolledBackAt = new Date().toISOString();
    return rel;
  }

  static getRelease(releaseId: string): DeploymentReleaseRecord | undefined {
    return this.releases.get(releaseId);
  }

  static reset(): void {
    this.releases.clear();
  }
}
