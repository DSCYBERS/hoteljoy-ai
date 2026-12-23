# AI Hotel OS — SaaS 2.0 Custom Domain Factory & SSL Automation

## 1. Domain Types Supported

1. **Default Platform Subdomains**:
   - Format: `https://[hotel-subdomain].hoteljoy.ai`
   - Instant allocation during the Tenant Provisioning Saga.
2. **Hotel Direct Booking Custom Hostnames**:
   - Format: `https://stay.palmoasisresort.com`
   - Fully white-labeled guest booking portal with automated SSL provisioning.
3. **Reseller SaaS Management Portals**:
   - Format: `https://portal.asiatraveltech.com`
   - White-label reseller command center with reseller-branded themes.

---

## 2. Verification Workflow & Takeover Prevention

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Hotel Administrator
    participant Factory as Custom Domain Factory
    participant DNS as Cloudflare Authoritative DNS

    Owner->>Factory: Request custom domain (stay.palmoasisresort.com)
    Factory->>Factory: Check Collision / Blacklist
    Factory-->>Owner: Challenge Token: _hoteljoy-challenge.stay.palmoasisresort.com TXT "hj-sec-99128"
    Owner->>DNS: Configure TXT challenge & CNAME to edge.hoteljoy.ai
    Owner->>Factory: Request Verification
    Factory->>DNS: Query TXT Record
    DNS-->>Factory: Matching Token Confirmed
    Factory->>Factory: Provision TLS Certificate & Activate Host Route
    Factory-->>Owner: Domain Verified & HTTPS Live
```

- **Collision Prevention**: Once claimed, a custom hostname cannot be claimed by another organization.
- **Reserved Subdomain Blacklist**: Names including `admin`, `api`, `app`, `auth`, `billing`, `system`, and `demo` are permanently reserved.
