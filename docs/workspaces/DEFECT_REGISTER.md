# AI Hotel OS — Discovered Defect Register & Resolution Log

## 1. Discovered Defects

| Defect ID | Severity | Affected Subsystem | Description | Root Cause | Status |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **DEF-01** | High | Front Desk / Check-in | Premature check-in permitted into uncleaned rooms | Missing physical room readiness validation in legacy front-desk handler | **FIXED** |
| **DEF-02** | Critical | Finance / Checkout | Guest checkout allowed with unsettled folio balances | Checkout mutation did not verify folio line item totals | **FIXED** |
| **DEF-03** | High | Housekeeping | Room status marked clean without checklist verification | Single-click status update bypassed 5-point sanitization items | **FIXED** |
| **DEF-04** | Critical | Security / Banking | Bank account change lacked MFA step-up verification | Settings form allowed direct edit without fresh login or MFA check | **FIXED** |
| **DEF-05** | High | F&B / POS | Restaurant room service orders not posted to PMS folio | POS orders operated in disconnected memory without folio posting | **FIXED** |
| **DEF-06** | Critical | Multitenant Security | Cross-tenant reservation query did not enforce caller scoping | Reservation lookup accepted arbitrary ID without verifying propertyId | **FIXED** |
| **DEF-07** | Medium | Reseller Portal | Reseller accounts could query hotel guest PII | Reseller boundary check was not enforced on customer export APIs | **FIXED** |
