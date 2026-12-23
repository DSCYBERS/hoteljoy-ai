# AI Hotel OS — Phase 6: CI/CD, Supply Chain & Release Governance

## 1. Pipeline Stages
`SOURCE_CHECK` -> `FORMAT_LINT` -> `TYPECHECK` -> `UNIT_TEST` -> `INTEGRATION_TEST` -> `SECURITY_SCAN` -> `BUILD` -> `CONTAINER_SCAN` -> `STAGING_DEPLOY` -> `E2E_VERIFICATION` -> `MIGRATION_CHECK` -> `PRODUCTION_APPROVAL` -> `GUARDED_DEPLOY` -> `POST_DEPLOY_HEALTH`

## 2. Safe Database Evolution
- **Expand-and-Contract Migrations**: Schema alterations are always backward-compatible.
- **Rollback Guard**: Never execute destructive SQL rollbacks (`DROP TABLE`) on production. Rollbacks revert application code and toggle feature flags while preserving data.
