# Phase 18: Application Registration & Versioned Manifest Contract
## Manifest Schema, Scope Declarations & Immutability

### 1. The App Manifest Schema
Every marketplace application declares its architectural boundaries through a versioned JSON manifest:
```typescript
interface MarketplaceAppManifest {
  manifestVersion: '1.0';
  appId: string;
  publisherId: string;
  appVersion: string; // Semantic versioning (e.g. 1.2.0)
  appType:
    | 'EXTERNAL_SAAS_CONNECTOR'
    | 'EMBEDDED_HOTEL_ADMIN_APP'
    | 'REPORTING_EXTENSION'
    | 'GUEST_EXPERIENCE_EXTENSION'
    | 'WORKFORCE_EXTENSION'
    | 'POS_INTEGRATION'
    | 'FINANCE_INTEGRATION'
    | 'SMART_PROPERTY_ADAPTER';
  displayName: string;
  description: string;
  supportedRegions: string[]; // e.g. ['US_EAST', 'EU_WEST']
  supportedProductVersions: string[];
  requiredModules: string[]; // e.g. ['CORE_PMS', 'FINANCE_ERP']
  requestedScopes: string[]; // e.g. ['hotel.reservations.summary.read']
  eventSubscriptions: string[]; // e.g. ['reservation.status.changed']
  callbackEndpoints: {
    webhookUrl?: string;
    healthCheckUrl?: string;
  };
  redirectUris: string[]; // Must be exact HTTPS; zero wildcards
  extensionPoints?: Array<{
    target: 'HOTEL_DASHBOARD_CARD' | 'REPORTS_PANEL' | 'GUEST_SERVICE_DRAWER';
    iframeUrl: string;
  }>;
  dataClasses: Array<'PUBLIC' | 'OPERATIONAL' | 'GUEST_PII' | 'FINANCIAL' | 'STAFF_HR'>;
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
  supportEmail: string;
  dataRetentionDeclarationDays: number;
}
```

### 2. Validation Invariants
- **No Wildcard Redirect URIs:** Redirect URIs must be explicit HTTPS endpoints (`http://localhost` allowed only in sandbox mode).
- **No Executable Code:** Manifests are purely declarative schemas; no inline JavaScript or dynamic evaluation.
- **Published Immutability:** Once an app version is `PUBLISHED`, its manifest cannot be altered. Changes require a new version submission (e.g. `1.2.1`).
- **Scope Expansion Gate:** If a new version requests additional scopes, installed hotel tenants are not silently upgraded. They must be notified and require renewed admin consent.
