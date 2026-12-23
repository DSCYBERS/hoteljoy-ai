# Phase 21: Global Hospitality Investment Intelligence — Investment Committee & Approvals

### 1. Multi-Role Independent Review
Consequential capital deployment requires distinct separation of duties:
1. `DEAL_SPONSOR`: Submits investment memorandum and business rationale.
2. `ASSET_MANAGER`: Verifies property operational assumptions and capex projections.
3. `FINANCE_REVIEWER`: Certifies debt terms, cash flow forecasts, and model integrity.
4. `RISK_REVIEWER`: Validates due diligence findings and risk register mitigations.
5. `LEGAL_REVIEWER`: Confirms title search, contract terms, and regulatory compliance.
6. `INVESTMENT_COMMITTEE_MEMBER`: Board/executive voting member with approval authority.
7. `AUTHORIZED_SIGNATORY`: Corporate officer empowered to sign binding transaction documents.

### 2. Cryptographic Snapshot Binding
Every decision memorandum is bound to an immutable digest:
$$\text{Digest} = \text{SHA256}(\text{canonicalJson}(\text{dealTerms}) \parallel \text{modelVersion} \parallel \text{modelDigest})$$

If underwriting assumptions or debt terms change after initial submission, the decision memorandum is flagged `MODEL_DRIFTED` and requires re-review.
