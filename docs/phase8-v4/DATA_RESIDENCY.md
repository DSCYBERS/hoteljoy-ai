# Phase 8 V4 — Regional Data Residency & Sovereignty
## EU GDPR Standard Contractual Clauses (SCC), One-Writer Rule & Failover Fencing

### 1. The Single Authoritative Writer Invariant

- Every hotel property has one designated **Home Region** (e.g. `eu-central-1` for European properties).
- All booking mutations, cancellations, room check-ins, and folio postings are committed exclusively in the Home Region primary database.
- Cross-region asynchronous replication is strictly read-only for reporting and global search caching.

### 2. Monotonic Leader Fencing During Failover

- Each property regional assignment carries a `writeFencingEpoch` counter.
- During failover:
  1. The former primary is fenced (read-only mode enabled).
  2. The new regional primary increments `writeFencingEpoch`.
  3. Any in-flight write with an older epoch is rejected with `LeaderFencingViolation`.
  4. This eliminates split-brain booking confirmation and double room allocations.

### 3. Cross-Border Data Transfer Controls

- For European properties:
  - Transfers to non-EU destinations require verification of an active EU Standard Contractual Clause (SCC) or an adequacy decision.
  - Unauthorized transfers are blocked by the Regional Governance Engine and logged to the compliance incident queue.
