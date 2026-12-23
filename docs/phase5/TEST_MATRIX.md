# Phase 5: Verification & Automated Test Matrix (35 Required Scenarios)

The Phase 5 test suite rigorously verifies all 35 operational scenarios required by the enterprise specification:

1. **Scenario 1**: Organization creation & tenant provisioning.
2. **Scenario 2**: Duplicate organization registration idempotency.
3. **Scenario 3**: Multi-property onboarding under single organization.
4. **Scenario 4**: Cross-tenant property access rejection (BOLA guard).
5. **Scenario 5**: Brand creation and property brand membership.
6. **Scenario 6**: Custom domain verification via DNS TXT challenge.
7. **Scenario 7**: Custom domain takeover rejection.
8. **Scenario 8**: White-label website publishing and rollback.
9. **Scenario 9**: Direct booking search against canonical inventory.
10. **Scenario 10**: Direct booking overbooking prevention under high concurrency.
11. **Scenario 11**: Expired quote re-pricing rejection.
12. **Scenario 12**: Accurate tax calculation on direct booking quote.
13. **Scenario 13**: Duplicate booking confirmation idempotency.
14. **Scenario 14**: Direct booking emits outbox event to Channel Manager.
15. **Scenario 15**: Verified guest enrollment into loyalty program.
16. **Scenario 16**: Eligible stay credits loyalty points exactly once.
17. **Scenario 17**: Cancelled / refunded stay reverses credited loyalty points.
18. **Scenario 18**: Atomic loyalty redemption prevents double-spending.
19. **Scenario 19**: Expired coupon rejection.
20. **Scenario 20**: Coupon usage limit enforcement and capacity reclamation on abandoned quote.
21. **Scenario 21**: Corporate contracted rate resolution via canonical rate engine.
22. **Scenario 22**: Unauthorized corporate traveler access rejection.
23. **Scenario 23**: Travel agency commission calculation and statements.
24. **Scenario 24**: Cross-agency booking access rejection.
25. **Scenario 25**: Group sales room block allocation without artificial inventory inflation.
26. **Scenario 26**: Marketing message blocked without active guest consent receipt.
27. **Scenario 27**: Instant suppression upon guest unsubscribe request.
28. **Scenario 28**: Manager approval gateway enforcement on marketing campaigns.
29. **Scenario 29**: Scoped integration API token validation.
30. **Scenario 30**: HMAC-SHA256 signature verification on outbound webhooks.
31. **Scenario 31**: Worker recovery and event re-processing from durable PostgreSQL outbox.
32. **Scenario 32**: SaaS subscription lapse enters grace period without deleting hotel operational records.
33. **Scenario 33**: Guest privacy data export (DPDP / GDPR compliance).
34. **Scenario 34**: Cross-property CRM access restrictions for property-level staff.
35. **Scenario 35**: Growth analytics calculation matching canonical ledger totals.
