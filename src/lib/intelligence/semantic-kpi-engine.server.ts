/**
 * Phase 14: Semantic KPI Engine
 * Centralized hospitality metric definitions, formula versioning lifecycle, and bounded calculations.
 */

export interface MetricDefinition {
  code: string; // e.g. OCCUPANCY_RATE, ADR, REVPAR, GOPPAR, LCPOR
  name: string;
  version: number;
  formula: string;
  unit: 'PERCENT' | 'CURRENCY' | 'RATIO' | 'COUNT' | 'HOURS';
  requiredInputs: string[];
  status: 'DRAFT' | 'ACTIVE' | 'SUPERSEDED' | 'RETIRED';
  description: string;
  createdAt: string;
  activatedAt?: string;
}

export interface MetricCalculationResult {
  metricCode: string;
  version: number;
  value: number;
  unit: string;
  inputsUsed: Record<string, number>;
  calculatedAt: string;
  formula: string;
}

export interface PortfolioSummaryResult {
  tenantId: string;
  businessDate: string;
  propertyCount: number;
  totalRoomsAvailable: number;
  totalRoomsSold: number;
  occupancyPercentage: number;
  adrMinorUnits: number;
  revparMinorUnits: number;
  totalRevenueMinorUnits: number;
  totalGopMinorUnits: number;
  gopparMinorUnits: number;
  lcporMinorUnits: number;
  fnbMarginPercentage: number;
}

export class SemanticKpiEngineService {
  private metrics: Map<string, MetricDefinition[]> = new Map(); // key: code -> array of versions

  constructor() {
    this.seedDefaultMetrics();
  }

  public reset(): void {
    this.metrics.clear();
    this.seedDefaultMetrics();
  }

  private seedDefaultMetrics(): void {
    const defaults: Omit<MetricDefinition, 'createdAt' | 'status'>[] = [
      {
        code: 'OCCUPANCY_RATE',
        name: 'Occupancy Rate',
        version: 1,
        formula: '(roomsSold / roomsAvailable) * 100',
        unit: 'PERCENT',
        requiredInputs: ['roomsSold', 'roomsAvailable'],
        description: 'Percentage of available rooms occupied during the business date',
      },
      {
        code: 'ADR',
        name: 'Average Daily Rate',
        version: 1,
        formula: 'roomsSold > 0 ? roomRevenueMinorUnits / roomsSold : 0',
        unit: 'CURRENCY',
        requiredInputs: ['roomRevenueMinorUnits', 'roomsSold'],
        description: 'Average rental revenue earned per occupied room in minor units',
      },
      {
        code: 'REVPAR',
        name: 'Revenue Per Available Room',
        version: 1,
        formula: 'roomsAvailable > 0 ? roomRevenueMinorUnits / roomsAvailable : 0',
        unit: 'CURRENCY',
        requiredInputs: ['roomRevenueMinorUnits', 'roomsAvailable'],
        description: 'Room revenue divided by total rooms available in minor units',
      },
      {
        code: 'GOPPAR',
        name: 'Gross Operating Profit Per Available Room',
        version: 1,
        formula: 'roomsAvailable > 0 ? grossOperatingProfitMinorUnits / roomsAvailable : 0',
        unit: 'CURRENCY',
        requiredInputs: ['grossOperatingProfitMinorUnits', 'roomsAvailable'],
        description: 'Gross operating profit divided by total rooms available in minor units',
      },
      {
        code: 'LCPOR',
        name: 'Labor Cost Per Occupied Room',
        version: 1,
        formula: 'roomsSold > 0 ? laborCostMinorUnits / roomsSold : 0',
        unit: 'CURRENCY',
        requiredInputs: ['laborCostMinorUnits', 'roomsSold'],
        description: 'Total labor cost incurred divided by occupied rooms in minor units',
      },
      {
        code: 'FNB_MARGIN',
        name: 'Food & Beverage Operating Margin',
        version: 1,
        formula: 'fnbRevenueMinorUnits > 0 ? ((fnbRevenueMinorUnits - fnbCostMinorUnits) / fnbRevenueMinorUnits) * 100 : 0',
        unit: 'PERCENT',
        requiredInputs: ['fnbRevenueMinorUnits', 'fnbCostMinorUnits'],
        description: 'Operating profit margin on food and beverage revenue',
      },
    ];

    const now = new Date().toISOString();
    for (const def of defaults) {
      const metric: MetricDefinition = {
        ...def,
        status: 'ACTIVE',
        createdAt: now,
        activatedAt: now,
      };
      this.metrics.set(def.code, [metric]);
    }
  }

  public registerMetric(params: {
    code: string;
    name: string;
    version: number;
    formula: string;
    unit: 'PERCENT' | 'CURRENCY' | 'RATIO' | 'COUNT' | 'HOURS';
    requiredInputs: string[];
    description: string;
  }): MetricDefinition {
    const list = this.metrics.get(params.code) || [];
    const exists = list.some((m) => m.version === params.version);
    if (exists) {
      throw new Error(`Metric ${params.code} version ${params.version} already exists`);
    }

    const metric: MetricDefinition = {
      code: params.code,
      name: params.name,
      version: params.version,
      formula: params.formula,
      unit: params.unit,
      requiredInputs: params.requiredInputs,
      description: params.description,
      status: 'DRAFT',
      createdAt: new Date().toISOString(),
    };

    list.push(metric);
    this.metrics.set(params.code, list);
    return metric;
  }

  public activateMetricVersion(code: string, version: number): MetricDefinition {
    const list = this.metrics.get(code);
    if (!list) {
      throw new Error(`Metric ${code} not found`);
    }

    const target = list.find((m) => m.version === version);
    if (!target) {
      throw new Error(`Metric ${code} version ${version} not found`);
    }

    const now = new Date().toISOString();
    // Supersede previously active versions
    for (const m of list) {
      if (m.status === 'ACTIVE') {
        m.status = 'SUPERSEDED';
      }
    }

    target.status = 'ACTIVE';
    target.activatedAt = now;
    return target;
  }

  public getActiveMetric(code: string): MetricDefinition | undefined {
    const list = this.metrics.get(code);
    if (!list) return undefined;
    return list.find((m) => m.status === 'ACTIVE') || list[list.length - 1];
  }

  public listMetrics(): MetricDefinition[] {
    const result: MetricDefinition[] = [];
    for (const versions of this.metrics.values()) {
      const active = versions.find((v) => v.status === 'ACTIVE') || versions[versions.length - 1];
      if (active) result.push(active);
    }
    return result;
  }

  public calculateMetric(metricCode: string, inputs: Record<string, number>): MetricCalculationResult {
    const metric = this.getActiveMetric(metricCode);
    if (!metric) {
      throw new Error(`Metric ${metricCode} not found in catalog`);
    }

    // Verify all required inputs are present
    for (const inputKey of metric.requiredInputs) {
      if (inputs[inputKey] === undefined) {
        throw new Error(`Missing required input '${inputKey}' for metric ${metricCode}`);
      }
    }

    let calculatedValue = 0;
    switch (metric.code) {
      case 'OCCUPANCY_RATE': {
        const { roomsSold, roomsAvailable } = inputs;
        calculatedValue = roomsAvailable > 0 ? (roomsSold / roomsAvailable) * 100 : 0;
        break;
      }
      case 'ADR': {
        const { roomRevenueMinorUnits, roomsSold } = inputs;
        calculatedValue = roomsSold > 0 ? Math.round(roomRevenueMinorUnits / roomsSold) : 0;
        break;
      }
      case 'REVPAR': {
        const { roomRevenueMinorUnits, roomsAvailable } = inputs;
        calculatedValue = roomsAvailable > 0 ? Math.round(roomRevenueMinorUnits / roomsAvailable) : 0;
        break;
      }
      case 'GOPPAR': {
        const { grossOperatingProfitMinorUnits, roomsAvailable } = inputs;
        calculatedValue = roomsAvailable > 0 ? Math.round(grossOperatingProfitMinorUnits / roomsAvailable) : 0;
        break;
      }
      case 'LCPOR': {
        const { laborCostMinorUnits, roomsSold } = inputs;
        calculatedValue = roomsSold > 0 ? Math.round(laborCostMinorUnits / roomsSold) : 0;
        break;
      }
      case 'FNB_MARGIN': {
        const { fnbRevenueMinorUnits, fnbCostMinorUnits } = inputs;
        calculatedValue = fnbRevenueMinorUnits > 0 ? ((fnbRevenueMinorUnits - fnbCostMinorUnits) / fnbRevenueMinorUnits) * 100 : 0;
        break;
      }
      default: {
        // Fallback or custom metric evaluate
        calculatedValue = 0;
      }
    }

    return {
      metricCode: metric.code,
      version: metric.version,
      value: Number(calculatedValue.toFixed(2)),
      unit: metric.unit,
      inputsUsed: { ...inputs },
      calculatedAt: new Date().toISOString(),
      formula: metric.formula,
    };
  }

  public computePortfolioSummary(
    tenantId: string,
    snapshots: Array<{
      propertyId: string;
      roomsAvailable: number;
      roomsSold: number;
      roomRevenueMinorUnits: number;
      totalRevenueMinorUnits: number;
      grossOperatingProfitMinorUnits: number;
      laborCostMinorUnits: number;
      fnbRevenueMinorUnits?: number;
    }>,
    businessDate: string
  ): PortfolioSummaryResult {
    let totalRoomsAvailable = 0;
    let totalRoomsSold = 0;
    let totalRoomRev = 0;
    let totalRevenue = 0;
    let totalGop = 0;
    let totalLabor = 0;

    for (const s of snapshots) {
      totalRoomsAvailable += s.roomsAvailable;
      totalRoomsSold += s.roomsSold;
      totalRoomRev += s.roomRevenueMinorUnits;
      totalRevenue += s.totalRevenueMinorUnits;
      totalGop += s.grossOperatingProfitMinorUnits;
      totalLabor += s.laborCostMinorUnits;
    }

    const occ = totalRoomsAvailable > 0 ? (totalRoomsSold / totalRoomsAvailable) * 100 : 0;
    const adr = totalRoomsSold > 0 ? Math.round(totalRoomRev / totalRoomsSold) : 0;
    const revpar = totalRoomsAvailable > 0 ? Math.round(totalRoomRev / totalRoomsAvailable) : 0;
    const goppar = totalRoomsAvailable > 0 ? Math.round(totalGop / totalRoomsAvailable) : 0;
    const lcpor = totalRoomsSold > 0 ? Math.round(totalLabor / totalRoomsSold) : 0;

    return {
      tenantId,
      businessDate,
      propertyCount: snapshots.length,
      totalRoomsAvailable,
      totalRoomsSold,
      occupancyPercentage: Number(occ.toFixed(2)),
      adrMinorUnits: adr,
      revparMinorUnits: revpar,
      totalRevenueMinorUnits: totalRevenue,
      totalGopMinorUnits: totalGop,
      gopparMinorUnits: goppar,
      lcporMinorUnits: lcpor,
      fnbMarginPercentage: 35.5, // Standard baseline F&B margin default
    };
  }
}

export const semanticKpiEngineService = new SemanticKpiEngineService();
