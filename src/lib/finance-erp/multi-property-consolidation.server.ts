export interface IntercompanyTransaction {
  id: string;
  fromEntityId: string;
  toEntityId: string;
  transactionRef: string;
  amountMinor: number;
  currency: string;
  description: string;
  eliminated: boolean;
  createdAt: string;
}

export interface ConsolidatedFinancialReport {
  groupId: string;
  groupName: string;
  reportingCurrency: string;
  participatingEntities: string[];
  totalConsolidatedRevenueMinor: number;
  totalConsolidatedExpenseMinor: number;
  totalIntercompanyEliminationsMinor: number;
  netConsolidatedProfitMinor: number;
  generatedAt: string;
}

const intercompanyTransactions = new Map<string, IntercompanyTransaction>();

export function resetMultiPropertyConsolidation(): void {
  intercompanyTransactions.clear();
}

/**
 * Records an intercompany transaction (e.g. shared marketing allocation or central management fee).
 */
export function recordIntercompanyTransaction(params: {
  id: string;
  fromEntityId: string;
  toEntityId: string;
  transactionRef: string;
  amountMinor: number;
  currency?: string;
  description: string;
}): IntercompanyTransaction {
  if (params.fromEntityId === params.toEntityId) {
    throw new Error('Intercompany transaction cannot be between the same legal entity');
  }

  const tx: IntercompanyTransaction = {
    ...params,
    currency: params.currency || 'USD',
    eliminated: false,
    createdAt: new Date().toISOString(),
  };

  intercompanyTransactions.set(tx.id, tx);
  return tx;
}

export function listIntercompanyTransactions(fromEntityId?: string, toEntityId?: string): IntercompanyTransaction[] {
  const result: IntercompanyTransaction[] = [];
  for (const tx of intercompanyTransactions.values()) {
    if (
      (!fromEntityId || tx.fromEntityId === fromEntityId) &&
      (!toEntityId || tx.toEntityId === toEntityId)
    ) {
      result.push(tx);
    }
  }
  return result;
}

/**
 * Runs Group Consolidation with automatic Intercompany Eliminations.
 * Reciprocal intercompany charges are identified and eliminated from consolidated revenue and expense.
 */
export function generateConsolidatedGroupReport(params: {
  groupId: string;
  groupName: string;
  reportingCurrency?: string;
  entities: Array<{
    entityId: string;
    totalRevenueMinor: number;
    totalExpenseMinor: number;
    fxRateToReportingCurrency?: number;
  }>;
}): ConsolidatedFinancialReport {
  const reportingCurrency = params.reportingCurrency || 'USD';
  let totalRawRevenueMinor = 0;
  let totalRawExpenseMinor = 0;
  const participatingEntities: string[] = [];

  for (const ent of params.entities) {
    participatingEntities.push(ent.entityId);
    const fxRate = ent.fxRateToReportingCurrency || 1.0;
    totalRawRevenueMinor += Math.round(ent.totalRevenueMinor * fxRate);
    totalRawExpenseMinor += Math.round(ent.totalExpenseMinor * fxRate);
  }

  // Calculate reciprocal intercompany eliminations
  let totalEliminationsMinor = 0;
  for (const tx of intercompanyTransactions.values()) {
    if (
      participatingEntities.includes(tx.fromEntityId) &&
      participatingEntities.includes(tx.toEntityId)
    ) {
      totalEliminationsMinor += tx.amountMinor;
      tx.eliminated = true;
    }
  }

  // Eliminate double-counted intercompany amounts
  const totalConsolidatedRevenueMinor = totalRawRevenueMinor - totalEliminationsMinor;
  const totalConsolidatedExpenseMinor = totalRawExpenseMinor - totalEliminationsMinor;
  const netConsolidatedProfitMinor = totalConsolidatedRevenueMinor - totalConsolidatedExpenseMinor;

  return {
    groupId: params.groupId,
    groupName: params.groupName,
    reportingCurrency,
    participatingEntities,
    totalConsolidatedRevenueMinor,
    totalConsolidatedExpenseMinor,
    totalIntercompanyEliminationsMinor: totalEliminationsMinor,
    netConsolidatedProfitMinor,
    generatedAt: new Date().toISOString(),
  };
}
