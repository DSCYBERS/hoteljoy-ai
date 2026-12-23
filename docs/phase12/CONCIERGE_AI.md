# Phase 12: Multilingual AI Hotel Concierge

### Grounding & Capabilities
The AI Concierge provides 24/7 guest assistance strictly grounded in verified property data:
- Operating hours for restaurants, pool, gym, and spa.
- Check-in and check-out policies, luggage storage, and parking rules.
- Room service menu offerings, pricing, and allergen disclosures.
- Local attractions and transportation options approved by the hotel.
- In-stay service request creation (housekeeping towels, extra pillows, luggage pickup).

### Absolute Security & Prompt Injection Invariants
1. **Zero Financial Mutation:** The AI Concierge CANNOT issue refunds, waive cancellation penalties, alter room rates, or apply arbitrary discounts. Any such guest inquiry is routed to the Front Desk Manager.
2. **Zero Access Control Mutation:** The AI Concierge CANNOT issue digital keys or unlock doors.
3. **Cross-Guest Isolation:** The AI cannot access or reveal any reservation details, names, or room numbers of other hotel guests.
4. **Prompt Injection Resistance:** Guest input text is treated strictly as untrusted query data. Delimiters and instruction override attempts are neutralized.
