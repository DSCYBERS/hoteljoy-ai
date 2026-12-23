# AI Hotel OS — Production First-Party OTA Channel Assurance

## 1. Distribution Engine Architecture
AI Hotel OS utilizes its owned, first-party Channel Manager rather than relying on third-party aggregators (SiteMinder, RateGain).

### Channel Capabilities Matrix:
| Channel | Adapter Type | Supported Operations | Capability State |
| :--- | :--- | :--- | :---: |
| **Booking.com** | First-Party XML/JSON | Two-way ARI, Inbound Bookings, Cancellations, Modifications | **SIMULATOR_CERTIFIED** |
| **Expedia** | First-Party QuickConnect | Two-way ARI, Bookings, Rate Restrictions, MinLOS | **SIMULATOR_CERTIFIED** |
| **Agoda** | First-Party YCS API | Inventory, Base Rates, Inbound Bookings | **SIMULATOR_CERTIFIED** |
| **Airbnb** | Direct Host API | Real-time calendar sync, direct messaging, guest verification | **SIMULATOR_CERTIFIED** |

---

## 2. Invariant Rules & Defense Against Overbooking
1. **Deduplication Inbox**: Incoming booking notifications are checked against `idempotency_key` and external reservation IDs before committing to the PMS.
2. **Versioned ARI Outbox**: Room and rate updates carry monotonically increasing revision numbers. Stale jobs cannot overwrite newer inventory counts.
3. **Dual-Publisher Cutover**: A property cannot publish live rates until the Hotel General Manager or Owner executes explicit cutover signoff.
4. **Truthful Provider State**: Live publishing requires certified production partner credentials. Simulator testing remains clearly marked as `SIMULATOR_CERTIFIED` and cannot be misrepresented as live production.
