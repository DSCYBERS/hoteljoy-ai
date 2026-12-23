# Phase 8 V4 — Integration Runtime Isolation & SSRF Shield
## External API Isolation, Hosted Container Sandbox Architecture & OWASP SSRF Defense

### 1. External Integration Isolation Model

In Phase 8 V4, third-party software operates strictly as **External API Clients** communicating over HTTPS:
- No foreign code executes inside the core Node.js/PMS process.
- No direct database connections (`DATABASE_URL`) are ever issued to third-party integrations.

### 2. Future Hosted Plugin Sandbox Specifications

If hosted micro-plugins are deployed on platform infrastructure:
- **Container Sandbox**: Dedicated container per tenant with non-root user.
- **Resource Constraints**: Capped at 128MB RAM, 0.2 vCPU, 5-second maximum execution timeout.
- **Filesystem**: Ephemeral read-only root with temporary in-memory scratch space (`/tmp` 16MB).
- **Network Egress**: Hard-restricted to declared destination domains; local VPC and metadata service endpoints blocked.

### 3. OWASP SSRF & DNS Rebinding Shield

1. **Protocol Restriction**: HTTPS only in production environments.
2. **IP Blacklist**: Blocks loopback (`127.0.0.1`), link-local (`169.254.169.254`), private RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and IPv6 equivalents (`::1`, `fc00::/7`).
3. **DNS Resolution Pinning**: Resolves DNS before egress dispatch to detect and drop DNS rebinding attempts.
