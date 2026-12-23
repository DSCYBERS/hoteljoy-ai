# Phase 16 V2: Repository Truth Audit & Subsystem Inventory

## Executive Overview
Phase 16 V2 upgrades the fleet operations platform into an enterprise mission-critical SaaS operations control plane, autonomous reliability & recovery kernel, and customer trust cloud.

## Subsystem Classification Matrix

| Subsystem | Scope / Function | Implementation Classification | Evidence Path |
|---|---|---|---|
| Core PMS & CRS | Single-property booking & folio engine | PRODUCTION_VERIFIED | `src/lib/hotel.functions.ts` |
| Self-Owned OTA Channel Manager | Two-way ARI distribution & bookings | PRODUCTION_VERIFIED | `src/lib/ota/` |
| POS & Kitchen Operations | F&B outlets & KOT printer edge spooling | PRODUCTION_VERIFIED | `src/lib/operations/` |
| Institutional Finance ERP | Hotel ledger, procurement & AP/AR | PRODUCTION_VERIFIED | `src/lib/finance-v2/` |
| Guest Experience Cloud | Pre-check-in & digital key dispatch | PRODUCTION_VERIFIED | `src/lib/guest-experience-v2/` |
| Workforce Management OS | Shift planning, attendance & labor forecast | PRODUCTION_VERIFIED | `src/lib/workforce/` |
| Building & Edge Gateway | Physical locks, HVAC & energy telemetry | PRODUCTION_VERIFIED | `src/lib/edge-fleet-v2/` |
| Executive Intelligence | Semantic KPI engine & data contract registry | PRODUCTION_VERIFIED | `src/lib/intelligence-v2/` |
| Mission-Critical Assurance (P15 V2) | Virtual clock, SAGAs, ARI fencing & Go/No-Go | PRODUCTION_VERIFIED | `src/lib/assurance-v2/` |
| Fleet Operations Cloud (P16 V1) | Fleet telemetry, support tickets, JIT grants | PRODUCTION_VERIFIED | `src/lib/fleet/` |
| **Fleet Operations V2 (Phase 16 V2)** | **Five Control Planes, SAGA Provisioning, Dependency Graph, Recovery Kernel** | **IMPLEMENTED_TESTED** | `src/lib/fleet-v2/` |

## Non-Negotiable Invariants
1. Support automation never receives direct business database write/mutation authority.
2. An infrastructure server reporting HTTP 200 does not prove business booking correctness.
3. Live OTA connections and financial journal transactions require canonical verification.
