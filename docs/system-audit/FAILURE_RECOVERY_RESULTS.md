# AI HOTEL OS — Failure Injection & Disaster Recovery Results

| Failure Injection Scenario | Injected Condition | System Response | Recovery & Data Preservation |
| :--- | :--- | :--- | :--- |
| **SaaS Control Plane Outage** | Control Plane marks OFFLINE | Local PMS transitions to autonomous data-plane mode | Hotel reservations and check-in continue without interruption. |
| **Duplicate Inbound Event** | Inbound OTA message replayed with same key | Idempotency engine detects duplicate key | Returns existing record without creating duplicate room charges. |
| **Out-of-Order Lifecycle Event** | Booking amendment with Sequence #1 arrives after #2 | Version comparison drops stale event | Ignores stale event and retains latest confirmed state. |
| **Folio Debt at Check-out** | Network attempts check-out while F&B charges unpaid | Transactional invariant throws blocking error | Prevents room status turnover until folio is marked settled. |
| **Overbooking Inventory Deficit** | Channel overbooks during flash sale | Lifecycle engine flags `CONFLICT_OVERBOOKED` | Escalated to Overbooking Resolution Desk with audit record. |
