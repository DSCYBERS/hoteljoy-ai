# Phase 14 V2: Master Data & Identity Mapping

### 1. Governed Master Entities
Hospitality groups operate across heterogeneous platforms where a single property or cost center possesses differing legacy identifiers. The Master Data Mapping Engine links these without mutating underlying source identities:
1. `ORGANIZATION`: Multi-property operating group or holding company
2. `BRAND`: Commercial hospitality flag (e.g. Grand Horizon Luxury, Summit Express)
3. `LEGAL_ENTITY`: Tax and corporate statutory entity (e.g. Horizon Bay OpCo LLC)
4. `PROPERTY`: Physical hotel establishment (e.g. Horizon Bay Resort)
5. `BUILDING`: Physical wing, tower, or structure within a property
6. `DEPARTMENT`: Operational division (Front Office, Housekeeping, F&B)
7. `COST_CENTER`: Accounting financial allocation code
8. `CHANNEL`: Distribution channel (Direct Web, Booking.com, Expedia, Corporate GDS)
9. `RATE_PLAN`: Commercial pricing tier (Best Available Rate, Corporate Negotiated, AAA)
10. `ROOM_TYPE`: Physical category (Standard King, Deluxe Suite, Penthouse)

### 2. Entity Mapping Provenance & Lifecycle
- `canonicalId`: Stable UUID assigned by Master Data Governance
- `sourceSystem`: System generating the identifier (`PMS`, `POS`, `GL`, `WORKFORCE`, `OTA`)
- `sourceEntityId`: Local key in source system
- `effectiveFrom` / `effectiveTo`: Temporal validity range
- `status`: `ACTIVE`, `PENDING_REVIEW`, `CONFLICT_DETECTED`, `ARCHIVED`
- `conflictReason`: Populated if duplicate mappings or conflicting brand definitions occur
