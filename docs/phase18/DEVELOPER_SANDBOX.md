# Phase 18: Developer Sandbox & Synthetic Fixtures
## Safe Testing Environments, Synthetic Data & Test OAuth Keys

### 1. Developer Sandbox Topology
To empower external developers to build and test robust integrations without touching production customer data, Phase 18 provides isolated developer sandboxes:
- **Synthetic Hotel Instance:** Pre-seeded with 40 rooms, synthetic guest reservations, housekeeping queues, and folio ledger balances.
- **Dedicated Sandbox OAuth Server:** Issues time-limited test access tokens valid only against sandbox API routes.
- **Simulator Integrations:** Simulated OTA reservations, mock payment gateways, and virtual smart lock responses.

### 2. Zero-Pollution Guardrails
- **No Production Route Access:** Sandbox tokens are cryptographically rejected at production API gateways.
- **No Real Payments or Hardware:** Mock payments return synthetic transaction references without touching real banking rails.
- **One-Click Fixture Reset:** Developers can wipe and repopulate sandbox fixtures to canonical baseline states anytime.
