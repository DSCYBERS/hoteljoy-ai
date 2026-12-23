# Phase 11 V2: API Contracts & Type Schemas

### Endpoints / Server Functions Overview

1. **Policy-as-Code:**
   - `getAccountingPolicies(tenantId, category?)`
   - `registerAccountingPolicy(tenantId, policy)`
   - `simulatePolicyImpact(tenantId, policyId, version)`

2. **Continuous Reconciliation:**
   - `runContinuousReconciliation(tenantId, propertyId, controlAccountPair?)`
   - `getReconciliationCases(tenantId, propertyId, status?)`
   - `resolveReconciliationCase(tenantId, caseId, resolutionDetails)`

3. **13-Week Cash Forecast:**
   - `get13WeekCashForecast(tenantId, propertyId, startingDate)`
   - `simulateCashFlowStress(tenantId, propertyId, shockParameters)`

4. **Revenue Leakage Radar:**
   - `scanRevenueLeakage(tenantId, propertyId)`
   - `getLeakageFindings(tenantId, propertyId, severity?)`
   - `remedyLeakageFinding(tenantId, findingId, remedyAction)`

5. **Capital Investment Studio:**
   - `evaluateCapitalProject(tenantId, projectParams)`
   - `submitCapexApproval(tenantId, projectId, tierLevel)`
   - `getCapitalProjects(tenantId, propertyId)`

6. **Debt & Covenant Monitor:**
   - `registerDebtAgreement(tenantId, agreementParams)`
   - `evaluateDebtCovenants(tenantId, agreementId, periodEnding)`
   - `getDebtFacilities(tenantId, propertyId)`

7. **Owner & Investor Reporting:**
   - `generateOwnerReportPackage(tenantId, propertyId, period, redactionLevel)`
   - `verifyAuditEvidenceHash(evidenceId)`

8. **Governed AI CFO:**
   - `queryAiCfoInsights(tenantId, propertyId, prompt)`
   - `runCfoScenarioSimulation(tenantId, propertyId, scenarioDefinition)`
   - `attemptAiMutation(tenantId, action)` -> *Must throw `SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED`*
