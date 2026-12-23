# Phase 17: Interactive Product Demo Cloud
## Synthetic Isolated Hotel Environments & Security Boundaries

### 1. Archetype Templates
To provide realistic demonstrations without risking live operational data, the Demo Cloud provisions ephemeral, pre-populated synthetic hotel instances:
1. **30-Room Boutique Hotel:** "The Azure Boutique, Carmel" (luxury amenities, high-touch concierge, direct booking engine).
2. **80-Room Independent Property:** "Highland Valley Inn" (front desk, housekeeping, restaurant POS integration).
3. **200-Room Resort & Conference Center:** "Emerald Palms Resort, Orlando" (multi-building, event spaces, guest self-check-in, extensive workforce scheduling).
4. **Multi-Property Group (5 Properties):** "Heritage Collection" (central reservations, cross-property folio settlement, executive BI dashboards).

### 2. Demo Isolation & Security Controls
```typescript
interface DemoEnvironmentSession {
  sessionId: string;
  templateType: 'BOUTIQUE_30' | 'INDEPENDENT_80' | 'RESORT_200' | 'MULTI_PROPERTY_GROUP';
  prospectAccountId: string;
  assignedSalesRepId: string;
  sandboxDatabaseSchema: string; // Isolated synthetic schema
  isSimulatedOtaActive: boolean; // Simulators ONLY; zero real OTA credentials
  expiresAt: string; // Ephemeral; default 4 hours, max 48 hours
  status: 'PROVISIONED' | 'ACTIVE' | 'EXPIRED' | 'TOMBSTONED';
}
```

### 3. Absolute Prohibitions in Demo Cloud
1. **Zero Real Guest Data:** All guest names, phone numbers, passport numbers, and credit cards are synthesized from Faker libraries with strict test Luhn algorithms.
2. **No Production API Keys:** Demo instances have no network route to real Stripe gateways, OTA live endpoints, or smart door lock controllers.
3. **Reset Isolation:** Resetting or wiping a demo instance operates exclusively on the dedicated sandbox schema, with zero impact on production hotel tenants.
