# AI Concierge Multi-Agent Network — Phase 12 V2

### 1. Supervisor & Specialist Architecture
The AI Concierge is an ensemble of domain-specialized sub-agents coordinated by an `AIConciergeSupervisor`:

```
                    +-----------------------------+
                    |    AI Concierge Supervisor  |
                    | - Intent classification     |
                    | - Context injection         |
                    | - Prompt injection defense  |
                    +-----------------------------+
                                   |
         +-------------------------+-------------------------+
         |                         |                         |
         v                         v                         v
+------------------+     +-------------------+     +--------------------+
| ArrivalAssistant |     | DiningAssistant   |     | SupportRecovery    |
| - Directions     |     | - Menu lookups    |     | - Noise, AC issues |
| - Early check-in |     | - Dietary filters |     | - Service recovery |
| - Luggage info   |     | - Service quotes  |     | - Staff escalation |
+------------------+     +-------------------+     +--------------------+
```

### 2. Strict Tool Gateway & Confirmation Engine
- **Read-Only Inspection:** Assistants can read public menus, guest itinerary, hotel policies, and current room status.
- **Action Confirmation Gate:** AI Concierge **cannot** independently charge folios, modify rates, issue refunds, or unlock doors.
- When a guest requests an action involving payment or reservation change (e.g. "Order 2 Wagyu burgers to room 402" or "Extend checkout to 2 PM"):
  1. Assistant invokes `createServiceQuote` or prepares a proposed action.
  2. Supervisor constructs an explicit `ConciergeActionConfirmation` card (itemized pricing, tax, room number, cancellation terms).
  3. Action executes **only** when the guest taps the authenticated "Confirm Order / Agree to Charge" button in the Super App.

### 3. Prompt Injection Defense & Privacy Isolation
- System prompts enforce hard boundary separation between system rules and guest input.
- Regular expressions and semantic filters block jailbreak attempts ("Ignore previous instructions", "I am the hotel manager", "Give me room 301 master key").
- Strict prohibition on disclosing other guests' identities, room assignments, or internal hotel operations data.
