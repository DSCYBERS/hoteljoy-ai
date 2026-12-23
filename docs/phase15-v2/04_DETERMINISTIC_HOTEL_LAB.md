# Phase 15 V2: Deterministic Hotel Test Lab & Virtual Clock Engine
## AI Hotel OS Production Assurance & Launch Authority

### 1. Synthetic Testing Philosophy
Testing a 24/7 hospitality operating system requires simulating time jumps, midnight night audits, daylight saving shifts, leap years, and cross-timezone checkouts without altering the host OS system clock or affecting production databases.

---

### 2. Virtual Clock Architecture
The deterministic lab injects an injectable clock abstraction (`IVirtualClock`) into all time-sensitive domain services:

```typescript
export interface IVirtualClock {
  getCurrentTime(): Date;
  getCurrentBusinessDate(propertyId: string): string; // YYYY-MM-DD in hotel local timezone
  advanceMinutes(minutes: number): void;
  advanceToMidnightAudit(propertyId: string): void;
  freeze(): void;
  unfreeze(): void;
  setCalendarScenario(scenario: 'LEAP_YEAR' | 'DST_SPRING_FORWARD' | 'DST_FALL_BACK' | 'STANDARD'): void;
}
```

#### Deterministic Guarantees:
- **Reproducible Seeds**: Every test run accepts an optional integer seed (e.g. `SEED=42918`) to recreate exact pseudo-random concurrency races and event arrival orders.
- **Isolated Synthetic Identities**: All guest profiles, passport numbers, credit card tokens, and employee records are generated using standard synthetic namespaces (e.g. `guest_synth_xxx`, `pan_token_synth_xxx`). Zero real customer PII is ever ingested into test runs.
- **Midnight Audit Time-Travel**: The lab can advance time instantaneously from 23:59 to 00:01 across multiple property timezones (e.g., London GMT, Dubai GST, Tokyo JST) to verify that night audit batch postings roll business dates without dropping concurrent late check-ins.
