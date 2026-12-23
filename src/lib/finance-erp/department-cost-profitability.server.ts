export interface USALIDepartmentalReport {
  propertyId: string;
  legalEntityId: string;
  reportingPeriod: string;
  totalAvailableRooms: number;
  roomsSold: number;
  occupancyRatePct: number;

  // Rooms Department
  roomsRevenueMinor: number;
  roomsDirectCostMinor: number;
  roomsDepartmentProfitMinor: number;

  // Food & Beverage Department
  foodRevenueMinor: number;
  beverageRevenueMinor: number;
  totalFAndBRevenueMinor: number;
  costOfSalesMinor: number;
  fAndBLaborCostMinor: number;
  fAndBDepartmentProfitMinor: number;

  // Total Operated Department Income
  totalOperatedDepartmentIncomeMinor: number;

  // Undistributed Operating Expenses
  adminAndGeneralMinor: number;
  informationTechMinor: number;
  salesAndMarketingMinor: number;
  propertyMaintenanceMinor: number;
  utilitiesEnergyMinor: number;
  totalUndistributedExpensesMinor: number;

  // Bottom Line Profitability
  grossOperatingProfitMinor: number; // GOP
  gopMarginPct: number;

  // Hospitality KPIs
  adr: number;
  revPar: number;
  gopPar: number;
  costPerOccupiedRoom: number;
}

export interface BudgetVarianceReport {
  departmentCode: string;
  accountCode: string;
  budgetMinor: number;
  actualMinor: number;
  varianceMinor: number; // actual - budget (favorable or unfavorable)
  variancePct: number;
}

const departmentalReports = new Map<string, USALIDepartmentalReport>();

export function resetDepartmentProfitability(): void {
  departmentalReports.clear();
}

/**
 * Computes USALI 12th Revised Edition Departmental Profit & Loss.
 */
export function generateUSALIDepartmentalReport(params: {
  propertyId: string;
  legalEntityId: string;
  reportingPeriod: string;
  totalAvailableRooms: number;
  roomsSold: number;
  roomsRevenueMinor: number;
  roomsDirectCostMinor: number;
  foodRevenueMinor: number;
  beverageRevenueMinor: number;
  costOfSalesMinor: number;
  fAndBLaborCostMinor: number;
  adminAndGeneralMinor: number;
  informationTechMinor: number;
  salesAndMarketingMinor: number;
  propertyMaintenanceMinor: number;
  utilitiesEnergyMinor: number;
}): USALIDepartmentalReport {
  const roomsDepartmentProfitMinor = params.roomsRevenueMinor - params.roomsDirectCostMinor;
  const totalFAndBRevenueMinor = params.foodRevenueMinor + params.beverageRevenueMinor;
  const fAndBDepartmentProfitMinor = totalFAndBRevenueMinor - (params.costOfSalesMinor + params.fAndBLaborCostMinor);

  const totalOperatedDepartmentIncomeMinor = roomsDepartmentProfitMinor + fAndBDepartmentProfitMinor;

  const totalUndistributedExpensesMinor =
    params.adminAndGeneralMinor +
    params.informationTechMinor +
    params.salesAndMarketingMinor +
    params.propertyMaintenanceMinor +
    params.utilitiesEnergyMinor;

  const grossOperatingProfitMinor = totalOperatedDepartmentIncomeMinor - totalUndistributedExpensesMinor;

  const totalRevenueMinor = params.roomsRevenueMinor + totalFAndBRevenueMinor;
  const gopMarginPct = totalRevenueMinor > 0 ? Number(((grossOperatingProfitMinor / totalRevenueMinor) * 100).toFixed(2)) : 0;

  const occupancyRatePct = params.totalAvailableRooms > 0
    ? Number(((params.roomsSold / params.totalAvailableRooms) * 100).toFixed(1))
    : 0;

  const adr = params.roomsSold > 0 ? Number(((params.roomsRevenueMinor / 100) / params.roomsSold).toFixed(2)) : 0;
  const revPar = params.totalAvailableRooms > 0 ? Number(((params.roomsRevenueMinor / 100) / params.totalAvailableRooms).toFixed(2)) : 0;
  const gopPar = params.totalAvailableRooms > 0 ? Number(((grossOperatingProfitMinor / 100) / params.totalAvailableRooms).toFixed(2)) : 0;
  const costPerOccupiedRoom = params.roomsSold > 0
    ? Number(((params.roomsDirectCostMinor / 100) / params.roomsSold).toFixed(2))
    : 0;

  const report: USALIDepartmentalReport = {
    ...params,
    occupancyRatePct,
    roomsDepartmentProfitMinor,
    totalFAndBRevenueMinor,
    fAndBDepartmentProfitMinor,
    totalOperatedDepartmentIncomeMinor,
    totalUndistributedExpensesMinor,
    grossOperatingProfitMinor,
    gopMarginPct,
    adr,
    revPar,
    gopPar,
    costPerOccupiedRoom,
  };

  const key = `${params.propertyId}:${params.reportingPeriod}`;
  departmentalReports.set(key, report);
  return report;
}

export function getDepartmentalReport(propertyId: string, reportingPeriod: string): USALIDepartmentalReport | null {
  return departmentalReports.get(`${propertyId}:${reportingPeriod}`) || null;
}

/**
 * Computes Budget vs Actual variance.
 */
export function calculateBudgetVariance(params: {
  departmentCode: string;
  accountCode: string;
  budgetMinor: number;
  actualMinor: number;
}): BudgetVarianceReport {
  const varianceMinor = params.actualMinor - params.budgetMinor;
  const variancePct = params.budgetMinor > 0
    ? Number(((varianceMinor / params.budgetMinor) * 100).toFixed(2))
    : 0;

  return {
    ...params,
    varianceMinor,
    variancePct,
  };
}
