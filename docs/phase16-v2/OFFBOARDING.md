# Phase 16 V2: Customer Data Portability & Governed Offboarding SAGA

## Offboarding SAGA Progression
1. `REQUESTED`: Verified by authorized customer DPO.
2. `AUTHORITY_REVIEW`: Confirmation of legal entity sign-off.
3. `CONTRACT_REVIEW`: Verification of final settlement terms.
4. `EXPORT_PREPARATION`: Packaging of GDPR Article 20 archive with SHA-256 integrity hash.
5. `INTEGRATION_CUTOVER_REVIEW`: Verification of external OTA partner continuity.
6. `LIVE_CONNECTOR_DISCONNECT`: Revocation of API keys, webhooks, and lock bridge tokens.
7. `ACCESS_REVOCATION`: Deactivation of user accounts and MFA sessions.
8. `DATA_RETENTION_REVIEW`: 90-day statutory holding period countdown.
9. `VERIFICATION`: Audited confirmation of data purge completion.
10. `CLOSED`: Cryptographic keys retired and tenant marked `TERMINATED_ARCHIVED`.
