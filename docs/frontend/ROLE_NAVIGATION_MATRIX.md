# Role navigation matrix

Navigation is filtered by the existing role rank engine in `src/lib/roles.ts` and `AppShell`.

| Area | Minimum role in current UI |
| --- | --- |
| Dashboard, settings | Maintenance |
| Reservations, guests, housekeeping, market, CRM | Receptionist |
| Rooms, maintenance, assets | Housekeeping or maintenance |
| Revenue and OTA | General manager |
| Corporate KPIs and reports | Accountant |
| Staff, roles, audit | General manager or super admin |
| GST settings | Hotel owner |

The server remains the source of truth. Navigation visibility is a usability aid and is not treated as authorization.
