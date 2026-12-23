/**
 * AI HOTEL OS — SAAS 2.0 VERSIONED HOTEL CONFIGURATION CONTROL
 * Manages versioned settings across 16 configuration families.
 * Strict Rule: A saved draft is NOT an activated configuration.
 */

export type ConfigurationFamily =
  | "ORGANIZATION"
  | "LEGAL_ENTITY"
  | "PROPERTY"
  | "ROOMS"
  | "RATES"
  | "GUEST_POLICIES"
  | "STAFF"
  | "PAYMENTS"
  | "OTA"
  | "MESSAGING"
  | "BRANDING"
  | "DOMAIN"
  | "PLUGINS"
  | "NOTIFICATIONS"
  | "ACCOUNTING"
  | "DATA_RETENTION";

export type ConfigStatus =
  | "DRAFT"
  | "VALIDATED"
  | "APPROVED"
  | "ACTIVE"
  | "SUPERSEDED"
  | "REVOKED";

export interface ConfigurationVersionRecord<T = any> {
  versionId: string;
  organizationId: string;
  propertyId?: string;
  family: ConfigurationFamily;
  versionNumber: number;
  payload: T;
  status: ConfigStatus;
  createdBy: string;
  approvedBy?: string;
  activatedAt?: string;
  createdAt: string;
}

class ConfigurationControlService {
  private versions: Map<string, ConfigurationVersionRecord[]> = new Map();

  private getKey(orgId: string, family: ConfigurationFamily, propertyId?: string): string {
    return `${orgId}:${propertyId || "global"}:${family}`;
  }

  /**
   * Saves a new draft configuration version.
   */
  public saveDraft<T>(params: {
    organizationId: string;
    propertyId?: string;
    family: ConfigurationFamily;
    payload: T;
    userId: string;
  }): ConfigurationVersionRecord<T> {
    const key = this.getKey(params.organizationId, params.family, params.propertyId);
    const existing = this.versions.get(key) || [];
    const nextVersion = existing.length + 1;

    const record: ConfigurationVersionRecord<T> = {
      versionId: `cfg_${params.family.toLowerCase()}_v${nextVersion}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      family: params.family,
      versionNumber: nextVersion,
      payload: params.payload,
      status: "DRAFT",
      createdBy: params.userId,
      createdAt: new Date().toISOString(),
    };

    existing.push(record);
    this.versions.set(key, existing);
    return record;
  }

  /**
   * Validates a draft configuration version.
   */
  public validateVersion(params: {
    organizationId: string;
    family: ConfigurationFamily;
    versionNumber: number;
    propertyId?: string;
    validator: (payload: any) => { valid: boolean; errors?: string[] };
  }): ConfigurationVersionRecord {
    const key = this.getKey(params.organizationId, params.family, params.propertyId);
    const versions = this.versions.get(key) || [];
    const record = versions.find((v) => v.versionNumber === params.versionNumber);
    if (!record) {
      throw new Error(`Version ${params.versionNumber} for ${params.family} not found`);
    }

    const result = params.validator(record.payload);
    if (!result.valid) {
      throw new Error(`Configuration validation failed: ${result.errors?.join(", ")}`);
    }

    record.status = "VALIDATED";
    return record;
  }

  /**
   * Approves and activates a validated configuration version, superseding prior active ones.
   */
  public activateVersion(params: {
    organizationId: string;
    family: ConfigurationFamily;
    versionNumber: number;
    propertyId?: string;
    approverUserId: string;
    approverRole: string;
  }): ConfigurationVersionRecord {
    if (params.approverRole !== "hotel_owner" && params.approverRole !== "super_admin") {
      throw new Error("Only a verified Hotel Owner or Super Admin can activate configuration versions.");
    }

    const key = this.getKey(params.organizationId, params.family, params.propertyId);
    const versions = this.versions.get(key) || [];
    const target = versions.find((v) => v.versionNumber === params.versionNumber);
    if (!target) {
      throw new Error(`Version ${params.versionNumber} not found`);
    }

    // Supersede previously active versions
    versions.forEach((v) => {
      if (v.status === "ACTIVE") {
        v.status = "SUPERSEDED";
      }
    });

    target.status = "ACTIVE";
    target.approvedBy = params.approverUserId;
    target.activatedAt = new Date().toISOString();
    return target;
  }

  /**
   * Retrieves the latest DRAFT configuration for a family if one exists.
   */
  public getDraft<T = any>(
    organizationId: string,
    family: ConfigurationFamily,
    propertyId?: string
  ): ConfigurationVersionRecord<T> | undefined {
    const key = this.getKey(organizationId, family, propertyId);
    const versions = this.versions.get(key) || [];
    return [...versions].reverse().find((v) => v.status === "DRAFT") as ConfigurationVersionRecord<T> | undefined;
  }

  /**
   * Retrieves the currently ACTIVE configuration for a family.
   */
  public getActiveConfiguration<T = any>(
    organizationId: string,
    family: ConfigurationFamily,
    propertyId?: string
  ): ConfigurationVersionRecord<T> | undefined {
    const key = this.getKey(organizationId, family, propertyId);
    const versions = this.versions.get(key) || [];
    return versions.find((v) => v.status === "ACTIVE") as ConfigurationVersionRecord<T> | undefined;
  }

  /**
   * Retrieves all versions for audit.
   */
  public getVersions(
    organizationId: string,
    family: ConfigurationFamily,
    propertyId?: string
  ): ConfigurationVersionRecord[] {
    const key = this.getKey(organizationId, family, propertyId);
    return this.versions.get(key) || [];
  }

  public reset(): void {
    this.versions.clear();
  }
}

export const configurationControl = new ConfigurationControlService();
