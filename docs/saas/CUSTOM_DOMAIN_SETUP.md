# AI Hotel OS — Custom Domain & SSL Routing Architecture

## 1. Multi-Tenant Domain Topologies

AI Hotel OS supports dual domain topologies for hospitality operators and white-label partners:

1. **Platform Vanity Subdomains**:
   - `https://palmoasis.hoteljoy.ai`
   - Instant activation with zero DNS configuration required.
2. **Dedicated Custom Domains**:
   - `https://stay.palmoasisresort.com`
   - Enterprise white-label branding with full CNAME routing and automated SSL certificate issuance.

---

## 2. Deterministic Verification Workflow

To prevent subdomain takeover and DNS hijacking, custom domains must satisfy a cryptographic challenge before traffic is routed to the tenant workspace:

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Hotel Administrator
    participant DomainManager as Custom Domain Manager
    participant DNS as Authoritative DNS Provider (Cloudflare / Route53)

    Owner->>DomainManager: Request custom domain registration (stay.palmoasisresort.com)
    DomainManager-->>Owner: Emit verification token: _hoteljoy-challenge.stay.palmoasisresort.com TXT "hj-verify-abc12345"
    Owner->>DNS: Add TXT verification record & CNAME to edge.hoteljoy.ai
    Owner->>DomainManager: Request DNS Verification
    DomainManager->>DNS: Query TXT record & CNAME target
    DNS-->>DomainManager: Matching challenge token confirmed
    DomainManager->>DomainManager: Issue SNI SSL Certificate & Activate Domain Route
    DomainManager-->>Owner: Domain Verified & HTTPS Active
```

---

## 3. Anti-Tenant Collision Guardrails

- **Unique Domain Constraint**: A custom domain can be associated with exactly one active tenant organization.
- **Reserved Subdomain Protection**: Platform names (`api`, `app`, `admin`, `system`, `auth`, `billing`) cannot be claimed by tenant organizations.
