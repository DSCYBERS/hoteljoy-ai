# AI Hotel OS — Phase 6: Cybersecurity & Security Operations (SecOps)

## 1. Threat Model & OWASP ASVS 5.0 Alignment
AI Hotel OS implements defense-in-depth across the application, database, and infrastructure layers:
- **Broken Object-Level Authorization (BOLA / IDOR)**: Every database query and API handler strictly verifies tenant and property scope.
- **Privileged Action Gateway**: Destructive and high-impact actions (production database restore, backup deletion, tenant data wipe, global configuration relaxation) require dual-custody approval or verified administrator MFA.
- **Sensitive Data Minimization**: Zero raw payment card credentials, CVVs, or unhashed passwords are stored. Telemetry and logs automatically scrub PII.
- **Software Supply Chain**: Automated dependency vulnerability scanning, lockfile checksum verification, container image scanning, and SBOM generation.

## 2. Security Operations Center (SOC)
Located at `/platform/infrastructure/security`:
- Real-time threat anomaly detection (credential stuffing, brute force, unauthorized cross-tenant queries).
- Security audit event streams with immutable tamper-evident logs.
- Automated token revocation and emergency session termination.
