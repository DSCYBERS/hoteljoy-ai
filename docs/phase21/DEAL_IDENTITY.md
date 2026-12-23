# Phase 21: Global Hospitality Investment Intelligence — Deal Identity & Opportunity Verification

### 1. Investment Entity Classifications
Hospitality investments involve complex, multi-tiered legal structures. Phase 21 explicitly distinguishes:
- `HOTEL_PROPERTY`: Physical asset and real estate folio (e.g. 150-room hotel in Denver).
- `PROPERTY_OWNER`: Legal title holding entity (e.g. Denver Hotel Realty LLC).
- `PROPERTY_OPERATOR`: Operating company employing on-site staff (e.g. Apex Management Co).
- `MANAGEMENT_COMPANY`: Third-party manager under operating contract.
- `BRAND / FRANCHISOR`: Intellectual property and reservation network licensor.
- `LANDLORD`: Ground lease holder (if ground-leased asset).
- `INVESTMENT_VEHICLE / ACQUIRING_ENTITY`: Special Purpose Vehicle (SPV) acquiring the asset.
- `LENDER`: Commercial mortgage bank or mezzanine debt provider.

A common brand affiliation does not imply land or building ownership. Cross-entity disclosures require verified legal authority.

### 2. Opportunity Lifecycle
```
DISCOVERED ──► EVIDENCE_COLLECTION ──► INITIAL_SCREENING ──► QUALIFICATION ──►
PRELIMINARY_UNDERWRITING ──► DUE_DILIGENCE ──► MODEL_REVIEW ──► RISK_REVIEW ──►
INVESTMENT_COMMITTEE ──► APPROVED_WITH_CONDITIONS (or APPROVED / REJECTED) ──►
TRANSACTION_PLANNING ──► CONTRACT_EXECUTION_REVIEW ──► COMPLETED_VERIFIED ──►
POST_INVESTMENT_MONITORING ──► CLOSED
```

### 3. Source Provenance Requirements
Every investment opportunity must register:
- `opportunityId`: Unique system identifier.
- `assetName`, `location`, `roomCount`: Physical asset metadata.
- `sourceReferences`: Documentation of broker OM, seller pitch, or land registry deed.
- `verificationStatus`: `UNVERIFIED`, `DOCUMENTED`, `INDEPENDENTLY_CONFIRMED`.
- `confidentialityClass`: `PUBLIC`, `INTERNAL`, `RESTRICTED_DEAL_TEAM`, `STRICT_CONFIDENTIAL_NDA`.
- `dataOwner`: Designated transaction lead.
