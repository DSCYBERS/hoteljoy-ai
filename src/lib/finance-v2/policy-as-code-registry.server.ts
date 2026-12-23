/**
 * Phase 11 V2: Versioned Accounting Policy Registry
 * Policy-as-Code for Hospitality Enterprises
 */

export interface AccountingPolicyDefinition {
  id: string;
  tenantId: string;
  category: 'REVENUE_RECOGNITION' | 'CAPITALIZATION' | 'CREDIT_LOSS' | 'TREASURY';
  name: string;
  code: string;
  description?: string;
  currentVersionId?: string;
  status: 'DRAFT' | 'ACTIVE' | 'SUPERSEDED';
  createdAt: string;
  updatedAt: string;
}

export interface AccountingPolicyVersion {
  id: string;
  policyId: string;
  versionNumber: number;
  parameters: {
    // For Capitalization
    minCapitalizationThresholdCents?: number;
    standardUsefulLifeYears?: Record<string, number>;
    depreciationConvention?: 'STRAIGHT_LINE_MID_MONTH' | 'STRAIGHT_LINE_FULL_MONTH';
    
    // For Revenue Recognition
    packageBreakdownRules?: Record<string, number>; // e.g., { room: 80, breakfast: 15, resort: 5 }
    cancellationRecognitionTiming?: 'IMMEDIATE' | 'DISPUTE_WINDOW_EXPIRY';
    
    // For Credit Loss (CECL / IFRS 9)
    lossMatrixBps?: {
      current: number;    // e.g. 50 (0.50%)
      days1To30: number;  // e.g. 100 (1.00%)
      days31To60: number; // e.g. 250 (2.50%)
      days61To90: number; // e.g. 1000 (10.00%)
      days91To120: number;// e.g. 2500 (25.00%)
      days120Plus: number;// e.g. 6000 (60.00%)
    };
    writeOffDaysThreshold?: number; // e.g. 180

    // For Treasury
    minOperatingReserveCents?: number;
    dualAuthPaymentThresholdCents?: number;
    
    [key: string]: any;
  };
  validFrom: string;
  validTo?: string;
  status: 'DRAFT' | 'ACTIVE' | 'SUPERSEDED';
  approvedBy?: string;
  createdAt: string;
}

export interface PolicySimulationResult {
  policyId: string;
  proposedVersion: number;
  capitalizationEvaluation?: {
    itemSampleCount: number;
    expensedCount: number;
    capitalizedCount: number;
    totalAmountCents: number;
    capitalizedAmountCents: number;
    expensedAmountCents: number;
  };
  creditLossEvaluation?: {
    totalArCents: number;
    simulatedProvisionCents: number;
    varianceVsCurrentProvisionCents: number;
  };
  simulationNotes: string[];
}

export class PolicyAsCodeRegistry {
  private policies: Map<string, AccountingPolicyDefinition> = new Map();
  private versions: Map<string, AccountingPolicyVersion[]> = new Map();

  public reset(): void {
    this.policies.clear();
    this.versions.clear();
  }

  public registerPolicy(
    tenantId: string,
    params: {
      category: AccountingPolicyDefinition['category'];
      name: string;
      code: string;
      description?: string;
      initialParameters: AccountingPolicyVersion['parameters'];
      validFrom: string;
      approvedBy?: string;
    }
  ): { policy: AccountingPolicyDefinition; version: AccountingPolicyVersion } {
    const policyId = `pol_${tenantId}_${params.code.toLowerCase()}_${Date.now()}`;
    const versionId = `polver_${policyId}_v1`;

    const version: AccountingPolicyVersion = {
      id: versionId,
      policyId,
      versionNumber: 1,
      parameters: params.initialParameters,
      validFrom: params.validFrom,
      status: 'ACTIVE',
      approvedBy: params.approvedBy || 'SYSTEM_ADMIN',
      createdAt: new Date().toISOString()
    };

    const policy: AccountingPolicyDefinition = {
      id: policyId,
      tenantId,
      category: params.category,
      name: params.name,
      code: params.code,
      description: params.description,
      currentVersionId: versionId,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.policies.set(policyId, policy);
    this.versions.set(policyId, [version]);

    return { policy, version };
  }

  public getPolicy(policyId: string): AccountingPolicyDefinition | undefined {
    return this.policies.get(policyId);
  }

  public getPolicies(tenantId: string, category?: AccountingPolicyDefinition['category']): AccountingPolicyDefinition[] {
    return Array.from(this.policies.values()).filter(p => {
      if (p.tenantId !== tenantId) return false;
      if (category && p.category !== category) return false;
      return true;
    });
  }

  public getActiveVersion(policyId: string, asOfDate?: string): AccountingPolicyVersion | undefined {
    const vers = this.versions.get(policyId) || [];
    const targetDate = asOfDate ? new Date(asOfDate).getTime() : Date.now();

    return vers
      .filter(v => v.status === 'ACTIVE')
      .find(v => {
        const from = new Date(v.validFrom).getTime();
        const to = v.validTo ? new Date(v.validTo).getTime() : Infinity;
        return targetDate >= from && targetDate <= to;
      });
  }

  public addPolicyVersion(
    tenantId: string,
    policyId: string,
    params: {
      parameters: AccountingPolicyVersion['parameters'];
      validFrom: string;
      approvedBy?: string;
    }
  ): AccountingPolicyVersion {
    const policy = this.policies.get(policyId);
    if (!policy || policy.tenantId !== tenantId) {
      throw new Error(`Policy not found or tenant mismatch: ${policyId}`);
    }

    const vers = this.versions.get(policyId) || [];
    const nextVersionNumber = vers.length + 1;

    // Supersede or cap the prior active version's validTo
    vers.forEach(v => {
      if (v.status === 'ACTIVE' && !v.validTo) {
        v.validTo = params.validFrom;
      }
    });

    const newVersionId = `polver_${policyId}_v${nextVersionNumber}`;
    const newVersion: AccountingPolicyVersion = {
      id: newVersionId,
      policyId,
      versionNumber: nextVersionNumber,
      parameters: params.parameters,
      validFrom: params.validFrom,
      status: 'ACTIVE',
      approvedBy: params.approvedBy || 'SYSTEM_CONTROLLER',
      createdAt: new Date().toISOString()
    };

    vers.push(newVersion);
    this.versions.set(policyId, vers);

    policy.currentVersionId = newVersionId;
    policy.updatedAt = new Date().toISOString();

    return newVersion;
  }

  public getPolicyVersionHistory(policyId: string): AccountingPolicyVersion[] {
    return this.versions.get(policyId) || [];
  }

  /**
   * Evaluates an asset purchase against capitalization policy:
   * Returns whether it should be capitalized or expensed directly.
   */
  public evaluateCapitalization(
    tenantId: string,
    itemCostCents: number,
    asOfDate?: string
  ): { shouldCapitalize: boolean; thresholdCents: number; accountRecommendation: string } {
    const policies = this.getPolicies(tenantId, 'CAPITALIZATION');
    const activePolicy = policies[0];
    const version = activePolicy ? this.getActiveVersion(activePolicy.id, asOfDate) : undefined;
    
    // Default threshold is $2,500.00 (250,000 cents)
    const thresholdCents = version?.parameters?.minCapitalizationThresholdCents ?? 250000;
    
    const shouldCapitalize = itemCostCents >= thresholdCents;
    const accountRecommendation = shouldCapitalize
      ? '17100_FIXED_ASSETS_FURNITURE_FIXTURES'
      : '55100_OPERATING_SUPPLIES_EQUIPMENT_EXPENSE';

    return {
      shouldCapitalize,
      thresholdCents,
      accountRecommendation
    };
  }

  /**
   * Simulates policy impact on a sample portfolio without modifying posted journals.
   */
  public simulatePolicyChange(
    tenantId: string,
    policyId: string,
    proposedParameters: AccountingPolicyVersion['parameters'],
    sampleData: {
      purchases?: Array<{ id: string; costCents: number }>;
      arAging?: { currentCents: number; days1To30Cents: number; days31To60Cents: number; days61PlusCents: number };
    }
  ): PolicySimulationResult {
    const policy = this.policies.get(policyId);
    if (!policy || policy.tenantId !== tenantId) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    const notes: string[] = [];
    const result: PolicySimulationResult = {
      policyId,
      proposedVersion: (this.versions.get(policyId)?.length || 0) + 1,
      simulationNotes: notes
    };

    if (policy.category === 'CAPITALIZATION' && sampleData.purchases) {
      const threshold = proposedParameters.minCapitalizationThresholdCents ?? 250000;
      let expensedCount = 0;
      let capitalizedCount = 0;
      let totalAmountCents = 0;
      let capitalizedAmountCents = 0;
      let expensedAmountCents = 0;

      sampleData.purchases.forEach(p => {
        totalAmountCents += p.costCents;
        if (p.costCents >= threshold) {
          capitalizedCount++;
          capitalizedAmountCents += p.costCents;
        } else {
          expensedCount++;
          expensedAmountCents += p.costCents;
        }
      });

      result.capitalizationEvaluation = {
        itemSampleCount: sampleData.purchases.length,
        expensedCount,
        capitalizedCount,
        totalAmountCents,
        capitalizedAmountCents,
        expensedAmountCents
      };

      notes.push(`Capitalization simulated at threshold $${(threshold / 100).toFixed(2)}: ${capitalizedCount} capitalized, ${expensedCount} expensed.`);
    }

    if (policy.category === 'CREDIT_LOSS' && sampleData.arAging && proposedParameters.lossMatrixBps) {
      const { current, days1To30, days31To60, days61PlusCents } = {
        current: proposedParameters.lossMatrixBps.current ?? 50,
        days1To30: proposedParameters.lossMatrixBps.days1To30 ?? 100,
        days31To60: proposedParameters.lossMatrixBps.days31To60 ?? 250,
        days61PlusCents: sampleData.arAging.days61PlusCents
      };

      const ar = sampleData.arAging;
      const totalAr = ar.currentCents + ar.days1To30Cents + ar.days31To60Cents + ar.days61PlusCents;
      
      const provCurrent = Math.round((ar.currentCents * current) / 10000);
      const prov1To30 = Math.round((ar.days1To30Cents * days1To30) / 10000);
      const prov31To60 = Math.round((ar.days31To60Cents * days31To60) / 10000);
      const prov61Plus = Math.round((ar.days61PlusCents * (proposedParameters.lossMatrixBps.days61To90 ?? 1000)) / 10000);

      const totalSimulatedProvision = provCurrent + prov1To30 + prov31To60 + prov61Plus;

      result.creditLossEvaluation = {
        totalArCents: totalAr,
        simulatedProvisionCents: totalSimulatedProvision,
        varianceVsCurrentProvisionCents: 0
      };

      notes.push(`Simulated CECL provision is $${(totalSimulatedProvision / 100).toFixed(2)} on total AR of $${(totalAr / 100).toFixed(2)}.`);
    }

    return result;
  }
}

export const policyAsCodeRegistry = new PolicyAsCodeRegistry();
