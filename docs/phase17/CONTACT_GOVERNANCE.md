# Phase 17: Contact Governance & Buyer Privacy
## Contact Verification, Role Scoping & Retention Policies

### 1. Contact Record Architecture
```typescript
interface CommercialContact {
  id: string;
  accountId: string;
  fullName: string;
  workEmail?: string;
  workPhone?: string;
  professionalRole: 'HOTEL_GENERAL_MANAGER' | 'HOTEL_OWNER' | 'OPERATIONS_DIRECTOR' | 'REVENUE_MANAGER' | 'IT_MANAGER' | 'CFO' | 'PROCUREMENT_MANAGER' | 'AUTHORIZED_SIGNATORY' | 'IMPLEMENTATION_CONTACT';
  identityStatus: 'VERIFIED' | 'SELF_REPORTED' | 'UNVERIFIED';
  isSignatoryAuthorized: boolean;
  jurisdiction: string; // e.g. 'US', 'GB', 'IN', 'EU_DE'
  subscriberType: 'CORPORATE' | 'INDIVIDUAL_SOLE_TRADER' | 'UNKNOWN';
  marketingConsentBasis: 'EXPLICIT_OPT_IN' | 'LEGITIMATE_INTEREST_CORPORATE' | 'EXISTING_CUSTOMER' | 'NONE';
  consentTimestamp?: string;
  optOutRecorded: boolean;
  retentionExpiresAt: string;
}
```

### 2. Signatory Authorization Guard
A contact with the title "General Manager" or "IT Director" is NOT automatically assumed to possess signatory authority. Contracts can only be executed by contacts verified with `isSignatoryAuthorized: true` (e.g. corporate officer, registered director, or power of attorney).

### 3. Data Minimization & Retention
- Personal non-work contact details (personal Gmail, personal mobile) are prohibited from collection.
- Contact records without active sales engagement within 24 months are automatically tombstoned and anonymized per GDPR Article 5(1)(e).
