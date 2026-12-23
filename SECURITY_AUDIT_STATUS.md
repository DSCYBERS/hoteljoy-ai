# Security audit status

Audit mode: `offline` source/configuration review. Collection date: 2026-11-21 (Asia/Calcutta).

This ledger records only controls verified against repository evidence. A PASS is not a claim that production is 100% secure.

## Cleared in this pass

| Checklist | Result | Evidence and verification |
| --- | --- | --- |
| 036, 059, 060 | PASS | Removed the hardcoded Clerk fallback and made the app fail closed when the Clerk publishable key is missing: `src/routes/__root.tsx`. Production build passed. |
| 083, 084, 085 | PASS (local) | `npm run lint`, `npm run build`, and `npm audit --omit=dev` completed successfully; npm audit reported 0 known vulnerabilities. |
| 511, 513, 515-519 | PASS (configuration) | CSP and browser security headers are present in `vercel.json`, `Caddyfile`, and `public/_headers`; `unsafe-eval` was removed and `frame-ancestors 'none'` / `form-action 'self'` were added. |
| 521 | PASS (audited source) | No hardcoded Clerk test key remains in the audited source/configuration; privileged Supabase credentials are referenced only from server-side code paths. |
| 711-713, 717 | PASS (local) | `package-lock.json` and `bun.lock` are committed; `npm audit --omit=dev` reported 0 known vulnerabilities. |
| 731-738 | PASS (current tree scan only) | Current working tree scan found no credential, private-key, AWS, GitHub, or Slack token patterns. Repository history was not available through the installed Git CLI. |
| 801-810, 821-840 | PASS (source controls) | Payment code validates amounts/currency, uses integer paise, server-side provider calls, and idempotency keys; OTA booking payloads have size/count caps and HMAC authentication. |
| 851-855 | PASS (source controls) | OTA booking webhooks verify raw-body HMAC signatures using constant-time comparison. The OTA sync job now uses a dedicated `OTA_SYNC_CRON_SECRET`; the public Supabase key is no longer accepted as an admin trigger credential. |
| 651-660, 698 | PASS (configuration) | Removed default database/JWT/OTA secrets from both Compose files and added `.dockerignore` exclusions for environment files, local state, and build artifacts. Docker CLI validation remains unavailable. |
| Authenticated infrastructure access | PASS (source/build) | All infrastructure server functions require Supabase authentication and an operator role (`super_admin`, `hotel_owner`, `general_manager`, or `manager`). Client-provided operator IDs are ignored in favor of the authenticated server identity. |
| Infrastructure truthfulness | PASS (source) | Removed seeded SLO/release records from dashboard output and added an explicit unconfigured-control-plane state. The current infrastructure service layer is not a real provider integration yet. |

## Open findings

| Checklist | Severity | Observed evidence | Required next step |
| --- | --- | --- | --- |
| 026, 041-050, 075 | High | `supabase/all_migrations.sql` contains broad `USING (true)` policies and phase-4 `FOR ALL` policies for authenticated users. The phase-4 tables have `property_id`, but the reviewed schema does not provide a reliable user-to-property authorization mapping for a safe replacement. | Define the canonical property-membership relation, then replace broad policies with membership- and role-aware `USING` / `WITH CHECK` policies and run cross-tenant isolation tests. |
| 421-429 | Needs live verification | RLS is enabled on many tables, but policy coverage is inconsistent; several phase-4 tables have RLS enabled without explicit policies while others use broad policies. | Apply migrations in a disposable Supabase project and test anonymous, authenticated, cross-property, and service-role access using actual database roles. |
| 520, 600-669 | Not verifiable offline | Production response headers, TLS, Cloudflare/WAF, DNS, backups, runtime identity, and infrastructure controls require access to the deployed environment/provider accounts. | Run an authorized passive/active production review with the deployed hostname and provider evidence. |
| 699, 721, 724, 741, 751-760, 761-780 | Not verifiable/offline gap | No `.github` workflow directory, Docker CLI, Vitest dependency, or SBOM/provenance configuration was found in the reviewed tree. | Add CI security gates, container/IaC scanning, test execution, SBOM generation, and artifact provenance before release. |
| Real infrastructure operations | High / open | `src/lib/infrastructure/*.server.ts` still stores topology, backups, incidents, and releases in process memory; backup/restore/deploy buttons are not connected to AWS/Supabase/Cloudflare/Kubernetes APIs. | Select the actual control-plane providers and provide their server-only credentials; then replace in-memory services with provider clients and end-to-end verification. |

## Verification limitations

- The repository does not declare Vitest as a dependency, so the requested Vitest security suite could not be executed locally; the attempted `npx` invocation was also blocked by the host PowerShell execution policy.
- No external target was tested. This pass is source/configuration-only and did not make network or production changes.
- Docker Compose syntax was not executed because the Docker CLI is unavailable in this environment; compose files were checked for removal of the previous default secrets.
- SHA-256 evidence for files changed in this pass at collection time:
  - `src/routes/__root.tsx`: `CFF80179C685FCF7B4293409E308937F90A519AE4E360B0B4B6D80AE12190FAD`
  - `vercel.json`: `8666A4F96DA2FD3B0EB36051D772386760F37AA8A387198258F5FEAF4804AF5A`
  - `Caddyfile`: `97C32940FF170BED7B8E871C529153258CE0CAA10DA21E977E5ECE0716A803F1`
  - `public/_headers`: `91C04B5736DC974D0FE0CDF116814716A4640EA59656222D84480822079173F4`
  - `src/routes/api/public/hooks/ota-sync.ts`: `6874C03EAACC07F31759D9115E8C9701852D24FAFF579E9C2FBFCAB96B5D0E0C`
  - `infra/docker/docker-compose.yml`: `444B0D753A3166244F5DA1D506D58E50C566E5FEF21F45DC2C7D8DA4429C36FA`
  - `docker-compose.yml`: `FAEF058CD6CFE41AC31FADD2B47D36EE5B0F91371020619EE6AD00EDEAC082DC`
  - `.dockerignore`: `0ADA8B81B0DDFD7650BE63FAF927DA55A257B7FBD461D20FE6A81798701B80CD`
