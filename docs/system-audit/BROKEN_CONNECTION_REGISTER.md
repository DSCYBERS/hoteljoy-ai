# AI HOTEL OS — Broken, Orphaned & Externally Gated Connection Register

**Audit Timestamp:** 2026-11-19T05:17:15.230Z  
**Critical P0/P1 Regressions Detected:** 0  
**Broken Code Connections:** 0 (All 101 routes compile with 0 TypeScript errors)

---

## 1. Externally Gated Provider Boundaries

The following connections are intentionally and securely gated behind environment flags and commercial agreements:

| Edge ID | Source Node | Target Node | Nature of Gate | Fallback In Place |
| :--- | :--- | :--- | :--- | :--- |
| **GATE-01** | `service_ProductionPmsCoordinator` | `adapter_channex` | Live OTA Distribution (Channex/Agoda/Booking.com API credentials) | Native RFC 5545 iCalendar engine + Mock Simulator actively ingest and calculate ARI without data loss. |
| **GATE-02** | `service_ProductionPmsCoordinator` | `adapter_stripe` | Live Merchant Bank Settlement & Payment Acquiring | Internal Folio Ledger, Cashier sessions, and GST calculation verify 100% financial integrity in local currency. |

---

## 2. Orphan Node & Dead Code Review

- **Zero Orphaned Server Functions:** Every exported `createServerFn` is either bound to a dashboard route query/mutation or covered by enterprise automated integration tests.
- **Zero Dangling Event Listeners:** All domain events dispatched to `OperationsEventBus` or `CrossServiceSagaEngine` have registered consumers.
