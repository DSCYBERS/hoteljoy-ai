# Phase 16 V2: Entitlement Evaluation Engine & Feature Boundaries

## Multi-Factor Server-Side Entitlement Check
A feature capability can be activated only if all 8 conditions evaluate to TRUE:
1. `TENANT_SUBSCRIPTION`: Contract covers the requested module tier.
2. `ROOM_QUOTA`: Active property room count is within contracted limits.
3. `ACTOR_PERMISSIONS`: Requesting user holds authorized RBAC permissions.
4. `PROPERTY_INCLUSION`: Specific property ID is entitled under the master contract.
5. `ENVIRONMENT_APPROVAL`: Feature is certified for production deployment.
6. `PHASE15_GATE_CLEARANCE`: Required Phase 15 release gate is satisfied.
7. `EXTERNAL_PARTNER_APPROVAL`: Live OTA/payment credentials have been certified.
8. `REGIONAL_POLICY`: Cloud region complies with data sovereignty mandates.

## Security Boundary
- A paid subscription CANNOT override missing OTA partner certification.
- An OpenFeature flag evaluation CANNOT bypass role-based access control.
- All entitlement evaluations occur strictly on the backend server.
