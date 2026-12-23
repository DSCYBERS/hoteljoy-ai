/**
 * Phase 18: Hotel Compatibility Policy Engine
 * Evaluates tenant module entitlements, platform version compatibility,
 * regional jurisdiction compliance, and Phase 15 production assurance tokens.
 */

import { AppManifest } from './app-manifest-engine.server';

export type CompatibilityStatus =
  | 'COMPATIBLE'
  | 'COMPATIBLE_WITH_CONFIGURATION'
  | 'APPROVAL_REQUIRED'
  | 'PROVIDER_BLOCKED'
  | 'INCOMPATIBLE'
  | 'INSUFFICIENT_INFORMATION';

export interface CompatibilityEvaluationResult {
  appId: string;
  appVersion: string;
  tenantId: string;
  status: CompatibilityStatus;
  isInstallable: boolean;
  missingModules: string[];
  missingRegions: string[];
  requiresHighRiskDualApproval: boolean;
  reasons: string[];
  evaluatedAt: string;
}

export class CompatibilityPolicyEngine {
  public evaluateCompatibility(params: {
    manifest: AppManifest;
    tenantId: string;
    tenantEnabledModules: string[];
    tenantRegion: string;
    platformVersion: string;
    hasActivePhase15GateToken?: boolean;
  }): CompatibilityEvaluationResult {
    const missingModules: string[] = [];
    const reasons: string[] = [];
    let status: CompatibilityStatus = 'COMPATIBLE';

    // 1. Module Prerequisites Check
    const enabledSet = new Set(params.tenantEnabledModules);
    for (const reqMod of params.manifest.requiredModules) {
      if (!enabledSet.has(reqMod)) {
        missingModules.push(reqMod);
      }
    }

    if (missingModules.length > 0) {
      status = 'INCOMPATIBLE';
      reasons.push(`Missing required platform modules: ${missingModules.join(', ')}`);
    }

    // 2. Geographic Region Support
    const regionSupported = params.manifest.supportedRegions.includes(params.tenantRegion.toUpperCase());
    if (!regionSupported) {
      status = 'INCOMPATIBLE';
      reasons.push(`Application does not support tenant region ${params.tenantRegion}`);
    }

    // 3. Platform Version Compatibility
    if (params.manifest.supportedProductVersions.length > 0) {
      const match = params.manifest.supportedProductVersions.some(
        v => v === params.platformVersion || v === '*'
      );
      if (!match) {
        status = 'INCOMPATIBLE';
        reasons.push(`Incompatible platform release. Requires ${params.manifest.supportedProductVersions.join(', ')}; current is ${params.platformVersion}`);
      }
    }

    // 4. High-Risk Data Classes (Financial / Staff HR / Guest PII)
    const hasHighRiskScopes = params.manifest.dataClasses.some(
      dc => dc === 'FINANCIAL' || dc === 'STAFF_HR' || dc === 'GUEST_PII'
    );

    if (status === 'COMPATIBLE' && hasHighRiskScopes) {
      status = 'APPROVAL_REQUIRED';
      reasons.push('Application requests high-risk data scopes; dual administrator authorization required.');
    }

    // 5. Phase 15 Release Gate
    if (params.manifest.appType === 'FINANCE_INTEGRATION' && !params.hasActivePhase15GateToken) {
      status = 'PROVIDER_BLOCKED';
      reasons.push('Underlying financial ledger capability requires active Phase 15 production release verification token.');
    }

    const isInstallable = status === 'COMPATIBLE' || status === 'APPROVAL_REQUIRED' || (status as CompatibilityStatus) === 'COMPATIBLE_WITH_CONFIGURATION';

    return {
      appId: params.manifest.appId,
      appVersion: params.manifest.appVersion,
      tenantId: params.tenantId,
      status,
      isInstallable,
      missingModules,
      missingRegions: regionSupported ? [] : [params.tenantRegion],
      requiresHighRiskDualApproval: hasHighRiskScopes,
      reasons,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

export const compatibilityPolicyEngine = new CompatibilityPolicyEngine();
