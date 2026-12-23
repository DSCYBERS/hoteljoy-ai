# Phase 8 V4 — Global Hospitality Integration Cloud & Enterprise Architecture
## Integration Fabric, Trust Hierarchy & Control Plane vs Regional Data Plane

### 1. Enterprise Topology

```mermaid
flowchart TD
    subgraph GlobalControlPlane ["Global Control Plane (Cloud Orchestration)"]
        DevTrust["Developer Trust & Identity Hub (MFA, RBAC)"]
        AppRegistry["Immutable App Version & Manifest Registry"]
        OAuthPlatform["OAuth 2.0 Authorization Server (RFC 9700 / 10017)"]
        PolicyEngine["Default-Deny Policy & Consent Engine"]
        CertLab["Partner Certification & Contract Testing Lab"]
        MarketplaceBilling["Marketplace Commercial Ledger & Settlements"]
        OpsCenter["Global Integration Operations Center"]
    end

    subgraph IntegrationGateway ["Ingress & Event Ingress Fabric"]
        APIGW["Tenant-Scoped API Gateway (RFC 9457 Errors, Quotas)"]
        EventNetwork["CloudEvents Delivery Network (HMAC-SHA256, DLQ)"]
        SSRFShield["OWASP SSRF & DNS Rebinding Firewall"]
        AuditStream["Append-Only Immutable Integration Audit Stream"]
    end

    subgraph RegionalDataPlanes ["Regional Authoritative Data Planes (One Writer Per Property)"]
        subgraph EUZone ["EU Sovereign Zone (eu-central-1)"]
            PMS_EU["Hotel PMS & Guest Stays"]
            CRS_EU["Canonical CRS & Room Inventory"]
            Folio_EU["Folios & Financial Records"]
        end

        subgraph USZone ["US Zone (us-east-1)"]
            PMS_US["Hotel PMS & Guest Stays"]
            CRS_US["Canonical CRS & Room Inventory"]
            Folio_US["Folios & Financial Records"]
        end

        subgraph APACZone ["APAC Zone (ap-southeast-1)"]
            PMS_APAC["Hotel PMS & Guest Stays"]
            CRS_APAC["Canonical CRS & Room Inventory"]
            Folio_APAC["Folios & Financial Records"]
        end
    end

    subgraph ExternalEcosystem ["External Partner Ecosystem"]
        ExtApps["Partner Cloud Business Apps"]
        LocalHWBridge["On-Premises Local Bridge (mTLS WebSocket)"]
        AIAgents["Permission-Scoped Hotel AI Extensions"]
    end

    GlobalControlPlane --> IntegrationGateway
    ExternalEcosystem --> IntegrationGateway
    IntegrationGateway --> RegionalDataPlanes
```

### 2. Architectural Separation & Core Invariants

1. **Strict Plane Isolation**:
   - **Global Control Plane**: Manages developer organizations, app manifests, subscriptions, and platform governance. No guest transactional folios or stay histories reside in the control plane.
   - **Regional Hotel Data Plane**: The single authoritative source of truth for hotel reservations, inventory, guest stays, and folios. Each property has exactly one primary authoritative write region.
   - **Integration Plane**: Manages permission grants, API client credentials, CloudEvents delivery attempts, circuit breakers, and connector health.
2. **Zero In-Process Third-Party Code**:
   - Third-party partner integrations run outside the core PMS/CRS process as external API clients or sandboxed isolated runtimes.
3. **No Dual OTA Publishers**:
   - The platform's direct OTA Channel Manager remains the sole authoritative channel publisher. Marketplace listings never create competing ARI streams.
