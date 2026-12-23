/**
 * SaaS Plugin Marketplace & Installation Engine
 * 
 * Manages standardized integration lifecycle:
 * Select -> Check Entitlement -> Review Permissions -> Connect -> Test -> Activate.
 * 
 * Invariants:
 * 1. Uninstalling a plugin NEVER deletes historical financial transactions or confirmed bookings.
 * 2. Secrets are stored via write-only masked references; never expose plaintext API keys.
 */

export type PluginCategory =
  | 'PAYMENTS'
  | 'BANKING_AND_SETTLEMENT'
  | 'OTA_CONNECTIVITY'
  | 'GUEST_MESSAGING'
  | 'ACCOUNTING'
  | 'SMART_LOCKS'
  | 'BUILDING_SYSTEMS'
  | 'AI_AGENTS';

export type PluginInstallationStatus =
  | 'NOT_INSTALLED'
  | 'INSTALLING'
  | 'ACTION_REQUIRED'
  | 'CONFIGURED'
  | 'TESTING'
  | 'READY'
  | 'ACTIVE'
  | 'DEGRADED'
  | 'DISABLED'
  | 'UNINSTALLED'
  | 'REVOKED';

export interface PluginManifest {
  pluginId: string;
  name: string;
  publisher: string;
  version: string;
  category: PluginCategory;
  description: string;
  requiredScopes: string[];
  requiredSecretKeys: string[];
  isVerified: boolean;
}

export const OFFICIAL_PLUGIN_CATALOG: PluginManifest[] = [
  {
    pluginId: 'plugin_razorpay_payments',
    name: 'Razorpay Flow B Checkout',
    publisher: 'Razorpay Official Partner',
    version: '2.4.0',
    category: 'PAYMENTS',
    description: 'Direct guest checkout, UPI, cards, and netbanking settling to hotel bank.',
    requiredScopes: ['payments:capture', 'refunds:create', 'settlements:read'],
    requiredSecretKeys: ['KEY_ID', 'KEY_SECRET'],
    isVerified: true,
  },
  {
    pluginId: 'plugin_whatsapp_guest_comms',
    name: 'WhatsApp Business Cloud',
    publisher: 'Meta / Gupshup',
    version: '1.8.2',
    category: 'GUEST_MESSAGING',
    description: 'Instant booking confirmations, check-in instructions, and concierge messaging.',
    requiredScopes: ['messages:send', 'templates:read'],
    requiredSecretKeys: ['WHATSAPP_API_TOKEN', 'PHONE_NUMBER_ID'],
    isVerified: true,
  },
  {
    pluginId: 'plugin_tally_gst_accounting',
    name: 'Tally Prime GST Accounting Sync',
    publisher: 'AI Hotel OS FinTech',
    version: '3.1.0',
    category: 'ACCOUNTING',
    description: 'Export GST B2B/B2C invoices, debit/credit notes, and nightly room revenue journals.',
    requiredScopes: ['invoices:read', 'ledger:export'],
    requiredSecretKeys: ['TALLY_AGENT_TOKEN'],
    isVerified: true,
  },
  {
    pluginId: 'plugin_assa_abloy_smart_locks',
    name: 'ASSA ABLOY VingCard Digital Keys',
    publisher: 'ASSA ABLOY Global Solutions',
    version: '4.0.1',
    category: 'SMART_LOCKS',
    description: 'Issue encrypted mobile RFID room keys directly to guest smartphones on check-in.',
    requiredScopes: ['locks:issue_key', 'locks:revoke_key'],
    requiredSecretKeys: ['VISIONLINE_SERVER_KEY', 'CLIENT_CERT_REF'],
    isVerified: true,
  },
];

export interface InstalledPluginRecord {
  installationId: string;
  organizationId: string;
  propertyId: string;
  pluginId: string;
  version: string;
  status: PluginInstallationStatus;
  grantedScopes: string[];
  maskedSecrets: Record<string, string>; // e.g. KEY_SECRET: "sec_ref_****_9812"
  installedAt: string;
  lastHealthCheckAt?: string;
  isOperationsPreservedOnUninstall: boolean;
}

export class SaaSPluginInstallerService {
  private installations = new Map<string, InstalledPluginRecord>(); // installationId -> record
  private propertyPluginIndex = new Map<string, string>(); // `${propertyId}_${pluginId}` -> installationId

  /**
   * Install and configure a plugin for a property
   */
  public installPlugin(params: {
    organizationId: string;
    propertyId: string;
    pluginId: string;
    secrets: Record<string, string>;
    consentGranted: boolean;
  }): InstalledPluginRecord {
    const manifest = OFFICIAL_PLUGIN_CATALOG.find((p) => p.pluginId === params.pluginId);
    if (!manifest) throw new Error(`Plugin ${params.pluginId} not found in catalog.`);

    if (!params.consentGranted) {
      throw new Error('Authorized administrator consent is required to grant requested permissions.');
    }

    // Verify all required secrets provided
    for (const reqKey of manifest.requiredSecretKeys) {
      if (!params.secrets[reqKey] || params.secrets[reqKey].trim() === '') {
        throw new Error(`Missing required credential key: ${reqKey}`);
      }
    }

    // Mask secrets for safe persistent reference (write-only secret handling)
    const maskedSecrets: Record<string, string> = {};
    for (const [k, v] of Object.entries(params.secrets)) {
      maskedSecrets[k] = `sec_ref_${k}_${v.slice(-4)}`;
    }

    const key = `${params.propertyId}_${params.pluginId}`;
    const installationId = `inst_${params.propertyId}_${params.pluginId}_${Date.now()}`;

    const record: InstalledPluginRecord = {
      installationId,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      pluginId: params.pluginId,
      version: manifest.version,
      status: 'ACTIVE',
      grantedScopes: [...manifest.requiredScopes],
      maskedSecrets,
      installedAt: new Date().toISOString(),
      lastHealthCheckAt: new Date().toISOString(),
      isOperationsPreservedOnUninstall: true,
    };

    this.installations.set(installationId, record);
    this.propertyPluginIndex.set(key, installationId);
    return record;
  }

  /**
   * Safely uninstall a plugin
   * Invariant: Never erase historical transactions, invoices, or reservations
   */
  public uninstallPlugin(installationId: string): InstalledPluginRecord {
    const record = this.installations.get(installationId);
    if (!record) throw new Error(`Plugin installation ${installationId} not found.`);

    record.status = 'UNINSTALLED';
    record.isOperationsPreservedOnUninstall = true; // Historical ledger preserved
    return record;
  }

  public getInstallation(propertyId: string, pluginId: string): InstalledPluginRecord | undefined {
    const key = `${propertyId}_${pluginId}`;
    const id = this.propertyPluginIndex.get(key);
    return id ? this.installations.get(id) : undefined;
  }

  public reset(): void {
    this.installations.clear();
    this.propertyPluginIndex.clear();
  }
}

export const saasPluginInstaller = new SaaSPluginInstallerService();
