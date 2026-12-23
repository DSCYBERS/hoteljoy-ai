# PHASE 13 V2 — GLOBAL LABOR POLICY ENGINE
## Policy-as-Code, Multi-Jurisdiction Rules & Deterministic Evaluation

### 1. Multi-Jurisdiction Policy Profiles
The policy engine enforces effective-dated statutory limits across global hotel jurisdictions:

| Jurisdiction | Mandatory Weekly Cap | Daily Rest Interval | Break Requirements | Overtime Multiplier | Special Provisions |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **India (4 Labour Codes 2025/2026)** | 48 hours | 12 hours continuous | 30m break per 5h continuous work | $2.0\times$ normal wage ($>8\text{h/day}$ or $>48\text{h/wk}$) | Moonlighting / dual employment barred; state rules checked |
| **EU (Working Time Directive & AI Act)** | 48 hours (4-month rolling avg) | 11 hours continuous | 20m rest per 6h shift | $1.5\times$ base overtime | Night work capped at 8h/24h period; AI Act high-risk worker governance |
| **US (FLSA & California)** | 40 hours | 8 hours recommended | 30m meal break per 5h; 10m rest per 4h | $1.5\times$ over 40h; $2.0\times$ over 12h/day (CA) | Split-shift premium; strict penalty for missed meal periods |
| **ILO Convention 172** | 48 hours | Adequate daily rest | Regular weekly rest days | Premium pay for public holidays | Applicable to hotels, restaurants, and tourism establishments |

### 2. Evaluation Decision Contract
```json
{
  "evaluationId": "eval-98231",
  "employeeId": "emp-4019",
  "employmentRelationshipId": "rel-8812",
  "propertyId": "prop-delhi-01",
  "proposedShiftId": "sh-552",
  "policyVersion": 3,
  "decision": "BLOCKED",
  "checks": [
    { "rule": "EMPLOYMENT_ACTIVE", "result": "PASS" },
    { "rule": "PROPERTY_ASSIGNMENT", "result": "PASS" },
    { "rule": "ROLE_QUALIFICATION", "result": "PASS" },
    { "rule": "MINIMUM_REST", "result": "FAIL", "reason": "Only 9.5h rest between shifts; policy requires 12.0h." }
  ],
  "requiresHumanReview": true,
  "publishable": false
}
```

### 3. Non-Waivable Hard Constraints
- Minimum rest intervals between consecutive shifts.
- Maximum statutory weekly working hour caps.
- Mandatory certified qualifications for restricted hazardous tasks (Chemicals, High-Voltage Electrical, HVAC EPA).
- **Hard Rule:** Schedulers cannot override non-waivable statutory rules; exceptions are only permitted where the legal rule explicitly defines an authorized emergency waiver with executive sign-off.
