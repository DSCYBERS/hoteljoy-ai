# Phase 20: Global Hospitality Network Intelligence — Data Sharing Policies

### 1. Data Classification Tiers
1. `NON_SENSITIVE_METADATA`: Property name, room count, country, timezone, brand flag.
2. `PROPERTY_OPERATIONAL_AGGREGATE`: Daily occupancy percentage, clean room count, open work orders count.
3. `GROUP_FINANCIAL_AGGREGATE`: Combined revenue, portfolio RevPAR, aggregate GOPPAR.
4. `RESTRICTED_COMMERCIAL_INFORMATION`: Future rate pace, individual contract terms, commission structures.
5. `GUEST_PERSONAL_DATA`: Guest names, phone numbers, passport details, loyalty IDs, room preferences.
6. `EMPLOYEE_PERSONAL_DATA`: Employee names, national IDs, contact info, disciplinary records, medical notes.
7. `FINANCIAL_TRANSACTION_DATA`: Credit card tokens, bank account numbers, specific folio itemizations.
8. `ACCESS_CREDENTIALS`: API keys, database connection strings, JWT signing secrets.
9. `DEVICE_SECURITY_DATA`: Door lock encryption keys, camera RTSP links, network switch configs.

### 2. Mandatory Restrictions Matrix
- Data classes 7, 8, and 9 (`FINANCIAL_TRANSACTION_DATA`, `ACCESS_CREDENTIALS`, `DEVICE_SECURITY_DATA`) are **NEVER** shared across properties or transmitted through the network layer.
- `GUEST_PERSONAL_DATA` may only be accessed during an active `GUEST_REACCOMMODATION` case with cryptographically verified guest consent and destination hotel acceptance.
- `EMPLOYEE_PERSONAL_DATA` is restricted to active `WORKFORCE_COORDINATION` cases and requires source GM, receiving GM, and employee consent.
- `RESTRICTED_COMMERCIAL_INFORMATION` is restricted to authorized group executives under valid management or common ownership agreements. Sharing between competing franchisees or independent hotels is strictly prohibited.
