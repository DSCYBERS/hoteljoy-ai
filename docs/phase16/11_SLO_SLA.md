# Phase 16: Technical Reliability SLOs vs Contractual SLAs

## Definitions & Operational Boundary
- **Service Level Objectives (SLOs)**: Internal engineering targets measuring technical system health (good requests / total valid requests).
- **Service Level Agreements (SLAs)**: Legally binding contractual commitments between AI Hotel OS SaaS and hotel customer organizations, with financial penalties (service credits) for non-compliance.

## Enterprise SLO Matrix (Technical)
- **API Availability**: 99.95% monthly uptime.
- **Reservation Create Latency**: P99 < 350ms.
- **Check-in Processing Latency**: P95 < 200ms.
- **Lock Key Dispatch**: P99 < 1.5 seconds.
- **OTA ARI Update Delivery**: P95 < 2.0 seconds.

## Contractual SLA Tiers
| Tier | Target Monthly Availability | P1 First Response | P1 Resolution Target | Credit Escalation |
|------|-----------------------------|-------------------|----------------------|-------------------|
| **Standard** | 99.5% | 60 mins | 8 hours | 5% bill credit per 0.5% breach |
| **Premium** | 99.9% | 30 mins | 4 hours | 10% bill credit per 0.5% breach |
| **Enterprise** | 99.99% | 15 mins | 2 hours | 20% bill credit per 0.2% breach |

## Clock Management
The SLA clock automatically pauses during `AWAITING_CUSTOMER_ACTION` or scheduled, approved maintenance windows.
