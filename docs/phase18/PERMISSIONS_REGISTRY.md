# Phase 18: Scoped Hotel API Permissions Registry
## Least-Privilege Granularity & Prohibited Capabilities

### 1. Approved Scopes Registry
Permissions follow a fine-grained, hierarchical naming standard:

| Scope Identifier | Data Classification | Business Purpose | High Risk? |
| :--- | :--- | :--- | :--- |
| `hotel.property.read` | `PUBLIC` | Read hotel address, room categories, public amenities. | No |
| `hotel.reservations.summary.read` | `OPERATIONAL` | Read check-in dates, room number, occupancy counts. | No |
| `hotel.inventory.summary.read` | `OPERATIONAL` | Read room type availability for staff planning. | No |
| `hotel.housekeeping.summary.read` | `OPERATIONAL` | Read room cleanliness status and inspection logs. | No |
| `hotel.guestservices.request.create`| `OPERATIONAL` | Submit maintenance or guest request ticket. | No |
| `hotel.finance.aggregate.read` | `FINANCIAL` | Read daily departmental revenue aggregates. | **Yes** |
| `hotel.staffing.coverage.read` | `STAFF_HR` | Read shift coverage levels without PII. | **Yes** |
| `hotel.guest.profile.read` | `GUEST_PII` | Read guest name and preferences with consent. | **Yes (Critical)** |

### 2. Strictly Prohibited Third-Party Scopes
The platform does not provide or permit:
- Direct write to core PMS booking tables.
- Live OTA inventory / rate publication outside the owned First-Party Channel Manager.
- Execution of arbitrary manual financial journal entries.
- Automated wire transfers or bank account disbursements.
- Modifying employee salary or compensation ledgers.
- Generic physical smart lock unlocking without secondary customer MFA.
- Global `*` or `admin` wildcard scopes.
