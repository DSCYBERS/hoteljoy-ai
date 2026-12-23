// AI HOTEL OS - PHASE 5
// App Marketplace, Scoped APIs & Webhooks Engine
// HMAC-SHA256 signature generation, replay defense, and least-privilege token verification

import * as crypto from 'crypto';

export interface IntegrationApp {
  id: string;
  name: string;
  slug: string;
  description: string;
  developer_name: string;
  required_scopes: string[]; // e.g. ["reservations:read", "guests:read"]
  is_verified: boolean;
}

export interface IntegrationInstallation {
  id: string;
  organization_id: string;
  property_id?: string | null;
  app_id: string;
  api_key: string;
  granted_scopes: string[];
  status: 'ACTIVE' | 'REVOKED';
  installed_at: string;
}

export interface OutboundWebhook {
  id: string;
  organization_id: string;
  target_url: string;
  event_types: string[]; // e.g. ["reservation.created", "loyalty.tier_changed"]
  secret_key: string;
  is_active: boolean;
  created_at: string;
}

export class IntegrationMarketplaceService {
  private static apps = new Map<string, IntegrationApp>();
  private static installations = new Map<string, IntegrationInstallation>();
  private static webhooks = new Map<string, OutboundWebhook>();

  static {
    // Seed standard verified ecosystem apps
    const standardApps: IntegrationApp[] = [
      {
        id: 'app_accounting_sync',
        name: 'QuickBooks / Xero Enterprise Accounting Bridge',
        slug: 'accounting-bridge',
        description: 'Auto-syncs closed night audit folios and invoices to enterprise general ledgers.',
        developer_name: 'HotelJoy Core Team',
        required_scopes: ['folios:read', 'financials:read'],
        is_verified: true,
      },
      {
        id: 'app_smart_locks',
        name: 'Assa Abloy / Dormakaba Mobile Key Engine',
        slug: 'smart-locks',
        description: 'Issues BLE mobile room keys on confirmed check-in and revokes on checkout.',
        developer_name: 'HotelJoy Access Systems',
        required_scopes: ['reservations:read', 'rooms:read'],
        is_verified: true,
      },
      {
        id: 'app_guest_messaging',
        name: 'Omnichannel Guest Messaging Gateway',
        slug: 'guest-messaging',
        description: 'Sends automated WhatsApp and SMS confirmation notices to opted-in direct guests.',
        developer_name: 'HotelJoy Communications',
        required_scopes: ['guests:read', 'reservations:read'],
        is_verified: true,
      },
    ];

    for (const app of standardApps) {
      this.apps.set(app.id, app);
    }
  }

  public static listAvailableApps(): IntegrationApp[] {
    return Array.from(this.apps.values());
  }

  public static installApp(params: {
    organizationId: string;
    propertyId?: string | null;
    appId: string;
    grantedScopes: string[];
  }): IntegrationInstallation {
    const app = this.apps.get(params.appId);
    if (!app) throw new Error('Integration app not found in marketplace');

    // Verify all requested scopes are supported
    const hasUnsupportedScopes = params.grantedScopes.some(s => !app.required_scopes.includes(s));
    if (hasUnsupportedScopes) {
      throw new Error('Requested scopes exceed application specifications');
    }

    const apiKey = `hj_live_${crypto.randomBytes(24).toString('hex')}`;
    const id = `inst_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const installation: IntegrationInstallation = {
      id,
      organization_id: params.organizationId,
      property_id: params.propertyId || null,
      app_id: params.appId,
      api_key: apiKey,
      granted_scopes: params.grantedScopes,
      status: 'ACTIVE',
      installed_at: new Date().toISOString(),
    };

    this.installations.set(id, installation);
    return installation;
  }

  public static validateApiKey(apiKey: string, requiredScope: string): { valid: boolean; installation?: IntegrationInstallation; error?: string } {
    for (const inst of this.installations.values()) {
      if (inst.api_key === apiKey && inst.status === 'ACTIVE') {
        if (!inst.granted_scopes.includes(requiredScope)) {
          return { valid: false, error: `Forbidden: API key lacks required scope '${requiredScope}'` };
        }
        return { valid: true, installation: inst };
      }
    }
    return { valid: false, error: 'Unauthorized: Invalid or revoked API key' };
  }

  public static registerWebhook(params: {
    organizationId: string;
    targetUrl: string;
    eventTypes: string[];
  }): OutboundWebhook {
    const id = `wh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const secretKey = `whsec_${crypto.randomBytes(32).toString('hex')}`;

    const webhook: OutboundWebhook = {
      id,
      organization_id: params.organizationId,
      target_url: params.targetUrl,
      event_types: params.eventTypes,
      secret_key: secretKey,
      is_active: true,
      created_at: new Date().toISOString(),
    };

    this.webhooks.set(id, webhook);
    return webhook;
  }

  public static signWebhookPayload(payload: string, secretKey: string, timestamp: number): string {
    const dataToSign = `${timestamp}.${payload}`;
    return crypto.createHmac('sha256', secretKey).update(dataToSign).digest('hex');
  }

  public static verifyWebhookSignature(payload: string, secretKey: string, signature: string, timestamp: number, toleranceSeconds = 300): boolean {
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - timestamp) > toleranceSeconds) {
      return false; // Replay attack defense
    }

    const expectedSignature = this.signWebhookPayload(payload, secretKey, timestamp);
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }

  public static listWebhooks(organizationId: string): OutboundWebhook[] {
    return Array.from(this.webhooks.values()).filter(w => w.organization_id === organizationId);
  }

  public static clear(): void {
    this.installations.clear();
    this.webhooks.clear();
  }
}
