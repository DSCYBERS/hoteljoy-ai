# Phase 14 V2: Source-of-Truth Registry 2.0 & Data Contracts as Code

### 1. Canonical Source Domains (20 Hotel Domains)
1. `PROPERTY`: Property master data, location, facilities, room configuration
2. `RESERVATION`: Bookings, stays, rates, cancellation terms, guest folios
3. `STAY`: In-house guest status, check-in, check-out, room moves
4. `PHYSICAL_ROOM`: Cleanliness, maintenance state, locks, physical room keys
5. `CHANNEL_DISTRIBUTION`: OTA inventory, parity, channel commissions, CRS
6. `RATE_AND_REVENUE`: Dynamic pricing, hurdle rates, rate plans, restrictions
7. `FRONT_DESK`: Keycard issuance, arrival queues, desk transactions
8. `HOUSEKEEPING`: Room credits, maid assignments, turndown, inspection status
9. `MAINTENANCE`: Work orders, HVAC/chiller repairs, asset maintenance schedules
10. `F_AND_B`: POS dining orders, table turns, kitchen orders, bar revenue
11. `GUEST_SERVICES`: Valet, concierge, spa bookings, baggage handling
12. `LOYALTY`: Member tiering, reward point accruals, redemptions
13. `FINANCIAL_GL`: Double-entry accounting, journals, trial balances, periods
14. `TREASURY`: Bank accounts, cash balances, disbursements, credit card settlements
15. `PROCUREMENT`: Purchase orders, goods receipt notes, vendor invoices, AP
16. `WORKFORCE`: Rosters, shifts, punches, break logs, overtime tracking
17. `PAYROLL`: Gross-to-net calculations, statutory deductions, wage ledgers
18. `BUILDING_TELEMETRY`: Energy meters (kWh), chiller temps, IAQ sensors, water
19. `SECURITY_INCIDENT`: Door lock audit logs, access violations, camera alarms
20. `AI_MODEL`: Active ML models, inference audit records, safety telemetry

### 2. Data Contract Specification Structure
```json
{
  "contractId": "contract.pms.reservations",
  "version": 2,
  "status": "ACTIVE",
  "owner": "front-office-engineering",
  "sourceSystem": "PMS",
  "schema": {
    "type": "object",
    "required": ["reservationId", "propertyId", "tenantId", "businessDate", "roomRevenueMinorUnits"],
    "properties": {
      "reservationId": { "type": "string" },
      "propertyId": { "type": "string" },
      "tenantId": { "type": "string" },
      "businessDate": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}$" },
      "roomRevenueMinorUnits": { "type": "integer", "minimum": 0 }
    }
  },
  "primaryKeys": ["reservationId"],
  "tenantField": "tenantId",
  "propertyField": "propertyId",
  "legalEntityField": "legalEntityId",
  "eventTime": "timestamp",
  "businessDate": "businessDate",
  "currencyFields": ["roomRevenueMinorUnits"],
  "dataClassification": "CONFIDENTIAL",
  "residencyRules": ["US_EAST", "EU_CENTRAL"],
  "freshnessExpectationSeconds": 180,
  "permittedConsumers": ["analytics.revenue", "analytics.executive", "reconciliation.pms_gl"]
}
```

### 3. Contract State Machine
`DRAFT` $\rightarrow$ `VALIDATING` $\rightarrow$ `OWNER_REVIEW` $\rightarrow$ `APPROVED` $\rightarrow$ `ACTIVE` $\rightarrow$ `DEPRECATED` $\rightarrow$ `RETIRED`.
A contract cannot transition to `ACTIVE` unless all automated tests in the Contract Test Laboratory succeed.
