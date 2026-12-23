# AI Hotel OS — White-Label Production 3.0: Custom Domain Verification & Anti-Hijacking

## 1. Domain Registration & Challenge Flow
```mermaid
sequenceDiagram
    participant Hotel as Hotel Admin
    participant DomainSvc as Custom Domains Service
    participant Cloudflare as Cloudflare for Platforms (Edge)
    participant DNS as External Authoritative DNS

    Hotel->>DomainSvc: registerDomain(hostname: "stay.horizonhotels.com", orgId)
    DomainSvc->>DomainSvc: Check Existing Ownership (Anti-Hijack Gate)
    DomainSvc->>DomainSvc: Generate Token ("aihotel-verify-[nonce]-[timestamp]")
    DomainSvc->>Hotel: Return Challenge Token (Record: PENDING)
    Hotel->>DNS: Adds TXT Record: _aihotel-challenge.stay.horizonhotels.com = [token]
    Hotel->>DomainSvc: verifyDnsChallenge(hostname, orgId, presentedTxt)
    DomainSvc->>DNS: Queries Authoritative TXT Record
    DomainSvc->>DomainSvc: Confirms Cryptographic Match
    DomainSvc->>Cloudflare: Issues Custom Hostname & Requests TLS Certificate
    Cloudflare-->>DomainSvc: TLS Certificate Provisioned (SSL: ISSUED)
    DomainSvc->>Hotel: Domain Verified & Active (isVerified: true, isActive: true)
```

## 2. Anti-Takeover Security Invariant
If a domain has already been registered and verified by Organization A, any attempt by an unauthorized Organization B to claim or register that same hostname is rejected with a `Security Exception: Hostname is already verified by another organization`.
