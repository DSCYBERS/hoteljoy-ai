# Phase 17: Hotel Market Intelligence Registry
## Verified Property Sourcing, Confidence Scoring & Evidence Management

### 1. Data Structure & Sourced Fields
Every hotel property discovered or imported into the registry must be substantiated by authentic evidence.
```typescript
interface HotelMarketRecord {
  id: string;
  propertyName: string;
  officialWebsite?: string;
  city: string;
  country: string;
  category: 'BOUTIQUE' | 'INDEPENDENT' | 'RESORT' | 'CHAIN_AFFILIATED' | 'BUSINESS' | 'LUXURY';
  evidencedRoomCount?: number;
  chainOrBrandName?: string;
  managementCompanyName?: string;
  operatingStatus: 'ACTIVE' | 'TEMPORARILY_CLOSED' | 'UNDER_RENOVATION' | 'UNVERIFIED';
  currentSoftwareStack?: string[];
  publicContactChannel?: string;
  evidenceSource: 'OFFICIAL_WEBSITE' | 'PUBLIC_REGISTRY' | 'HOSPITALITY_ASSOCIATION' | 'INBOUND_FORM' | 'PARTNER_REFERRAL' | 'DIRECT_INTRODUCTION';
  evidenceUrl?: string;
  confidenceScore: number; // 0.00 to 1.00
  researchStatus: 'UNRESEARCHED' | 'RESEARCHED' | 'VERIFIED' | 'DISQUALIFIED';
  verifiedAt?: string;
  verifiedBy?: string;
}
```

### 2. Strict Truthfulness Invariants
- **No Fabricated Data:** If a hotel website has no listed room count, the field remains `null` or `undefined`. Under no circumstances may AI agents infer or invent room counts or phone numbers.
- **Evidence Provenance:** Every attribute must link to a valid `evidenceSource`. Unverified directories cannot be elevated to `VERIFIED` without independent confirmation.
- **Missing Website Rule:** A missing website in a directory query is NOT proof of absence; it triggers `UNRESEARCHED` or `RESEARCHED` status with flagged confidence.
