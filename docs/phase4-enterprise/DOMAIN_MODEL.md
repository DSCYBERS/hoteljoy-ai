# Phase 4 Enterprise: Domain Model & Entity Relationships

## 1. Domain Entities Taxonomy

```
+-------------------+       +--------------------+       +----------------------+
|  Property / Org   | 1---* |  Physical Room     | 1---* | RoomStateTransition  |
+-------------------+       +--------------------+       +----------------------+
          | 1                         | 1                          | 1
          |                           |                            v
          | *                         | *                +----------------------+
          |                 +--------------------+       | HousekeepingTask     |
          |                 | MaintenanceTicket  |       +----------------------+
          v                 +--------------------+
+-------------------+
| BusinessDate      | <---+
+-------------------+     |
          | 1             |
          v               |
+-------------------+     |
| NightAuditRun     | ----+ (Controls Roll-Forward)
+-------------------+
          | 1
          v
+-------------------+
| NightAuditPosting | (Idempotent Nightly Room Revenue)
+-------------------+

+-------------------+       +--------------------+       +----------------------+
| PosOutlet         | 1---* | PosTable           | 1---* | PosOrder             |
+-------------------+       +--------------------+       +----------------------+
          | 1                                                      | 1
          v                                                        v
+-------------------+                                    +----------------------+
| Recipe            | 1---* [Ingredient Link] ---------> | PosOrderLine         |
+-------------------+                                    +----------------------+
          | 1                                                      | 1
          v                                                        v
+-------------------+                                    +----------------------+
| StockItem         | 1---* [Immutable Ledger] --------> | KitchenTicket        |
+-------------------+                                    +----------------------+
          | 1                                                      |
          v                                                        v
+-------------------+                                    +----------------------+
| StockMovement     |                                    | UnifiedFolioCharge   |
+-------------------+                                    +----------------------+
```

---

## 2. Master & Split Folios Domain
- **Master Folio**: Belongs to a Group Reservation or Corporate Entity (`company_id`). Captures accommodation, banquet venue charges, and authorized group billing.
- **Individual Guest Folio**: Captures room incidentals, restaurant dining, minibar, spa, and personal charges.
- **Folio Transfer**: Allows moving line items between individual and master folios with mandatory authorization and audit logs.
