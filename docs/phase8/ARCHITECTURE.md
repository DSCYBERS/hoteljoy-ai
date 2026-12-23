# Phase 8 — Global Platform Architecture
## Multi-Region Control Plane, Developer Marketplace & Partner Integration Gateway

### 1. Architectural Topology

```mermaid
flowchart TD
    subgraph GlobalControlPlane ["Global Control Plane (Centrally Managed)"]
        OrgReg["Organization & Tenant Registry"]
        AppCat["Marketplace App Catalog"]
        DevPlat["Developer Identity & Apps"]
        OAuthSvr["OAuth Authorization Server (RFC 9700/10017)"]
        GlobalSearch["Advisory Global Hotel Search Engine"]
        CertHub["Partner Certification Center"]
        FleetMon["Global Fleet & Telemetry Tower"]
    end

    subgraph IntegrationGateway ["Secure Integration & Ingress Gateway"]
        APIGW["API Gateway (Scope, Quota, Rate Limits)"]
        HookEngine["Signed Durable Webhook Dispatcher"]
        SSRFGuard["SSRF & Destination Firewall"]
        AuditLog["Immutable Append-Only Audit Stream"]
    end

    subgraph RegionalDataPlanes ["Regional Data Planes (One Authoritative Writer Per Property)"]
        subgraph RegionUS ["Home Region: us-east-1 (N. Virginia)"]
            PMS_US["Hotel PMS & Folios"]
            CRS_US["Inventory & CRS Canonical Engine"]
            OTA_US["Direct OTA Channel Manager"]
            DB_US[("PostgreSQL Primary US")]
        end

        subgraph RegionEU ["Home Region: eu-central-1 (Frankfurt)"]
            PMS_EU["Hotel PMS & Folios"]
            CRS_EU["Inventory & CRS Canonical Engine"]
            OTA_EU["Direct OTA Channel Manager"]
            DB_EU[("PostgreSQL Primary EU")]
        end

        subgraph RegionAPAC ["Home Region: ap-southeast-1 (Singapore)"]
            PMS_APAC["Hotel PMS & Folios"]
            CRS_APAC["Inventory & CRS Canonical Engine"]
            OTA_APAC["Direct OTA Channel Manager"]
            DB_APAC[("PostgreSQL Primary APAC")]
        end
    end

    subgraph EcosystemPartners ["Ecosystem & Hardware Partners"]
        DevApps["Developer REST/OAuth Apps"]
        HWHub["Hotel Hardware Bridge (Locks, POS, Printers)"]
        AIAgents["Permission-Scoped Hotel AI Extensions"]
        PaymentAdp["Regional Payment Gateways"]
    end

    GlobalControlPlane --> IntegrationGateway
    EcosystemPartners --> IntegrationGateway
    IntegrationGateway --> RegionalDataPlanes
```

### 2. Core Architectural Principles

1. **Separation of Control Plane and Data Plane**:
   - The Global Control Plane stores organization identities, marketplace app manifests, developer credentials, and platform entitlements.
   - The Property Data Plane in the home region remains the **single authoritative source of truth** for guest reservations, folios, room inventory, and operational transactions. No guest PII is copied to the central control plane without explicit legal consent and policy checks.
2. **Single Authoritative Writer per Property**:
   - Each property has exactly one active authoritative write region. Multi-region active-active writes to the same hotel are prohibited to eliminate split-brain reservations and inventory oversell.
3. **Least Privilege OAuth Integration Boundaries**:
   - Third-party apps access hotel data strictly through OAuth 2.0 Authorization Code Flow with PKCE, audience restriction, and granular scopes (e.g. `property:read`, `reservation:summary:read`). Raw SQL or database access is barred.
4. **Independent Ecosystem vs Direct OTA Channels**:
   - Listing an application or connector in our marketplace does NOT grant or imply access to private OTA APIs. Direct OTA ARI connections are governed by certified, property-authenticated provider contracts.
