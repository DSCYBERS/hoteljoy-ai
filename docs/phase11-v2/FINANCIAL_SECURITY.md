# Phase 11 V2: Financial Security & Segregation of Duties

### Segregation of Duties (SoD) Rules
1. **Invoice Creation vs Payment Authorization:**
   - The user who creates or enters an AP invoice CANNOT authorize or disburse the payment for that invoice.
2. **Journal Entry Preparation vs Posting:**
   - Standard manual journals must be prepared by a Staff Accountant and approved/posted by the Controller or Finance Manager.
3. **Bank Reconciliation vs Cash Receipt Posting:**
   - Cashiers who process guest check-in receipts CANNOT execute the bank statement reconciliation.
4. **AI Boundary Control:**
   - AI agent tokens are explicitly tagged with `role: "ai_advisory"`. Any request containing this role attempting mutation in financial namespaces is blocked at the gateway.
