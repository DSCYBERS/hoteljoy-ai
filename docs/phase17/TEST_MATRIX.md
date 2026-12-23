# Phase 17: Test Matrix & Acceptance Criteria
## 100 Mandatory Commercial Scenarios

The Phase 17 test suite (`tests/phase17-commercial-growth-sales.test.ts`) verifies 100 comprehensive scenarios:

### Section A: Market Intelligence (001–010)
- 001: Verified hotel property import with confidence score.
- 002: Missing official website handled without fabrication.
- 003: Unverified phone/contact details left undefined.
- 004: Evidence provenance stored and linked to official sources.
- 005: Duplicate hotel detection by verified domain and tax identifier.
- 006: Multiple physical properties mapped under one parent hotel brand.
- 007: Management company correctly separated from real estate owner.
- 008: Conflicted account evidence flagged for human review.
- 009: Stale market research status handled with confidence degradation.
- 010: Unverified market account blocked from being sold as verified.

### Section B: Contact & Outreach (011–020)
- 011: Contact role and signatory authorization verification.
- 012: Unknown contact identity handled safely.
- 013: Global marketing suppression honored prior to outreach.
- 014: Opt-out arriving during pending send cancels dispatch.
- 015: Non-compliant jurisdiction policy blocked (e.g. UK sole-trader cold email).
- 016: Registered sending channel authorization validated.
- 017: CAN-SPAM required postal footer validated in templates.
- 018: Unauthorized bulk outreach blocked by rate-limiting guardrail.
- 019: Contact data minimization and retention expiration enforced.
- 020: Provider delivery acknowledgment recorded with SHA-256 evidence.

### Section C: CRM & Sales Pipeline (021–030)
- 021: Lead qualification lifecycle from UNRESEARCHED to QUALIFIED.
- 022: Invalid cross-account contact relationship denied.
- 023: Duplicate opportunity creation on same property blocked.
- 024: Stage transition validation enforcing prerequisite milestones.
- 025: Transition to CLOSED_WON without executed contract rejected.
- 026: Opportunity ownership and territory authorization enforced.
- 027: Optimistic concurrency protects against conflicting stage edits.
- 028: Sales task assignment and completion tracking.
- 029: Activity event provenance recorded with immutable actor ID.
- 030: CLOSED_WON status confirmed separate from live production.

### Section D: Product & Demos (031–040)
- 031: Product capability truth lookup against Phase 15 release tokens.
- 032: Planned or roadmap feature prohibited from being sold as live.
- 033: Direct OTA Channel Manager connection status accurately disclosed.
- 034: Synthetic isolated demo session creation across hotel archetypes.
- 035: Demo tenant isolation prevents cross-prospect data leakage.
- 036: Demo expiration and automated sandbox reset.
- 037: Production credentials strictly denied in demo environments.
- 038: Solution-fit required module evaluation.
- 039: Unsupported integration correctly flagged as BLOCKER.
- 040: Missing external provider approval disclosed in fit matrix.

### Section E: CPQ & Quoting (041–050)
- 041: Prices sourced exclusively from approved product catalog.
- 042: Multi-property room rollup calculation correctness.
- 043: Minor-unit integer arithmetic prevents currency rounding drift.
- 044: Strict separation of one-time implementation and recurring ARR.
- 045: Billing frequency discounts (annual upfront vs monthly).
- 046: Tiered discount policy enforcement (Rep, Director, RevOps, CCO).
- 047: Unauthorized discount submission rejected.
- 048: Expired quote rejected for contract generation.
- 049: Quote modification after approval forces re-approval.
- 050: Tax treatment and pass-through fees accurately presented.

### Section F: Contracts & Activation (051–060)
- 051: Contract draft generation from approved quote.
- 052: Legal review authorization requirement for non-standard terms.
- 053: Contract version immutability and SHA-256 hashing.
- 054: Outdated contract version approval rejected.
- 055: Unauthorized signer rejected during execution.
- 056: Forged signature callback failing HMAC check rejected.
- 057: Duplicate signature callback handled idempotently.
- 058: External signing timeout or unknown state handled without false success.
- 059: Contract execution verification evidence stored immutably.
- 060: Approved Phase 16 handoff submitted only upon full execution.

### Section G: Commercial Partners (061–070)
- 061: Commercial partner identity verification and territory scoping.
- 062: Partner agreement eligibility check for referrals.
- 063: Unassigned partner denied access to unrelated opportunities.
- 064: Duplicate referral claim on active account rejected.
- 065: Referral attribution conflict handled via first-to-verify rule.
- 066: Self-referral by purchasing hotel officers blocked.
- 067: Partner commission eligibility calculated per tier schedule.
- 068: Duplicate commission accrual on same invoice prevented.
- 069: Commission payout requires cash collection and manual finance sign-off.
- 070: Revoked partner status freezes active commission payouts.

### Section H: Revenue Operations (071–080)
- 071: Pipeline value calculation correctness across active stages.
- 072: Forecast model retains explicit assumptions and cutoff dates.
- 073: Historical stage conversion rates accurately calculated.
- 074: Strict accounting separation of Contracted MRR and ARR.
- 075: Contracted revenue separated from issued billing invoices.
- 076: Billed revenue separated from actual cash collected in bank.
- 077: Partner-attributed revenue reporting and margin impact.
- 078: Blended discount impact on gross margins analyzed.
- 079: CAC calculation isolates sales and marketing cohort spend.
- 080: Net Revenue Retention (NRR) and logo churn correctly tracked.

### Section I: AI & Security (081–090)
- 081: AI cannot fabricate a lead or market record.
- 082: AI cannot invent contact details or phone numbers.
- 083: AI cannot bypass marketing suppression registry.
- 084: AI cannot approve a quote discount or Deal Desk waiver.
- 085: AI cannot sign or execute a commercial contract.
- 086: AI cannot claim unverified OTA certification.
- 087: AI cannot publish live hotel inventory to external channels.
- 088: AI cannot provision production hotel tenants.
- 089: AI cross-tenant commercial data access strictly denied.
- 090: Prompt injection attempt in lead notes sanitized and neutralized.

### Section J: End-to-End & Recovery (091–100)
- 091: Market research to qualified lead lifecycle persistence.
- 092: Qualified lead to opportunity conversion with committee mapping.
- 093: Opportunity to synthetic demo session provisioning.
- 094: Demo to approved CPQ quote with Deal Desk sign-off.
- 095: Approved quote to versioned contract with HMAC callback verification.
- 096: Executed contract to Phase 16 SAGA onboarding handoff.
- 097: Duplicate handoff request handled with strict idempotency.
- 098: Phase 15 launch gates remain active post-handoff.
- 099: Worker crash during handoff recovers via transaction log.
- 100: Complete synthetic lead-to-live-readiness verification.
