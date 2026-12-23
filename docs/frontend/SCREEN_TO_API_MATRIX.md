# Screen to API matrix

| Screen | Read path | Mutation path | Authorization | Evidence |
| --- | --- | --- | --- | --- |
| Dashboard | `getExecutiveDashboard` | `generateDailyInsights` | Supabase session middleware | Production build passes |
| Reservations | `listReservations`, `listGuests`, `listRooms` | `upsertReservation` | Supabase session middleware | Existing create form and query invalidation |
| Rooms | `listRooms`, `listRoomTypes` | `upsertRoom` | Supabase session middleware | Existing room management route |
| OTA control center | `listOtaConnections`, `listOtaEvents`, `otaSyncHealth`, `listOtaConflicts` | `queueOtaJob`, `runOtaSyncNow`, `retryOtaJob`, `resolveOtaConflict`, `updateOtaConnection` | Supabase session middleware | Existing retry, sync, conflict and activity panels |
| OTA setup wizard | connection, mapping and sync server functions | connection create/update functions | Supabase session middleware | Existing multi-step wizard |
| Guest booking | booking server functions | booking/payment functions | Public booking constraints plus server validation | Existing `/book` route |

No live provider state is inferred in the UI. OTA status, health, events, jobs, and errors come from persisted records or explicit backend responses.
