# AI Hotel OS — User Story Catalog Across All 19 Roles

## 1. Core Operations User Stories

- **US-01 (Receptionist Check-in)**: As a Receptionist, I want to find arriving guests by booking code, verify their identification, allocate an inspected clean room, and issue an encrypted mobile key so that the guest can enter their room safely without waiting.
- **US-02 (Housekeeping Turnover)**: As a Housekeeper, I want to view my priority list of departure rooms on my mobile interface, check off cleaning checklist items, and submit the room for inspection so that inventory becomes sellable again quickly.
- **US-03 (Supervisor Room Inspection)**: As a General Manager / Housekeeping Supervisor, I want to inspect a cleaned room, grade its quality score, and either approve it to `INSPECTED` status or return it for rework.
- **US-04 (In-Room Dining Order)**: As a Hotel Guest, I want to order dinner via the Guest Portal and charge it directly to my room folio so that I can enjoy convenient room service without paying immediately with physical cash or card.
- **US-05 (F&B POS Dispatch & Folio Posting)**: As an F&B Manager, I want to receive room-service tickets on the Kitchen Display System and automatically post the order total plus statutory GST to the guest's unified folio.
- **US-06 (Finance Folio Settlement)**: As a Finance Manager, I want to review guest folio line items (room charges, restaurant bills, GST), verify payments received via the merchant gateway, and generate a GST-compliant tax invoice.
- **US-07 (Receptionist Check-out)**: As a Receptionist, I want to check out departing guests, ensuring that unsettled balances are fully resolved, and automatically queue the room for housekeeping turnover.
- **US-08 (OTA ARI Synchronization)**: As an OTA Manager, I want our canonical PMS inventory changes to automatically generate outbound ARI messages to Booking.com, Expedia, and Agoda simulators, ensuring rate parity and zero overbookings.
- **US-09 (Maintenance Defect Escalation)**: As a Housekeeper or Guest, I want to report a broken HVAC or plumbing fault, triggering a high-priority work order for the Maintenance Technician and placing the room in `OUT_OF_ORDER` if safety is compromised.
- **US-10 (SaaS Tenant Isolation)**: As the Owner of Hotel B, I must never see or manipulate Hotel A's guest reservations, financial folios, or room inventory.
