# Phase 4 Enterprise: API Specifications & Typed Contracts

## 1. Overview
All Phase 4 Enterprise server functions are built with `@tanstack/react-start` and Zod schema validators. They enforce authentication, property authorization, role checks, and idempotency.

---

## 2. API Endpoints Table

| Method | Function / Endpoint | Purpose | Role Authorization |
|---|---|---|---|
| `GET` | `getOperationsControlTower` | Multi-department command center KPIs | Receptionist+ |
| `POST` | `runNightAuditPrecheck` | Evaluates audit blockers & open exceptions | Night Auditor / GM |
| `POST` | `executeNightAuditPosting` | Posts nightly room rates & taxes | Night Auditor / GM |
| `POST` | `closeNightAuditAndRollover` | Closes operating day & advances business date | Night Auditor / GM |
| `GET` | `getRoomAllocationSuggestions` | Advisory room ranking for pending arrivals | Receptionist+ |
| `POST` | `openCashierSession` | Opens cash drawer session with opening float | POS Cashier / Mgr |
| `POST` | `closeCashierSession` | Submits blind drop & reconciles drawer | POS Cashier / Mgr |
| `POST` | `transferFolioCharges` | Transfers line items between individual & master folios | Front Desk Mgr / GM |
| `GET` | `getRecipeFoodCostReport` | Recipe costing & stock consumption analysis | F&B Mgr / Chef |
| `POST` | `recordBanquetBooking` | Books event hall with time conflict checks | Banquet Mgr / Sales |
| `GET` | `getOperationalSlaStatus` | Monitors department SLA breach metrics | Duty Manager / GM |

---

## 3. Error Code Standards
- `ERR_BUSINESS_DATE_LOCKED`: Modifications to closed business dates are prohibited.
- `ERR_CASHIER_DISCREPANCY`: Cash drawer variance exceeds allowed threshold without manager override.
- `ERR_VENUE_CONFLICT`: Banquet event space is already reserved for the requested time.
- `ERR_IDEMPOTENCY_REPLAY`: Request with this idempotency key was already committed.
