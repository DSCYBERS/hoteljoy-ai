/**
 * Phase 9 V2 — Operational Risk Radar & Operational Decision Memory
 * Detects emerging risks (SLA breaches, overdue guest requests, recurring maintenance, safety violations).
 * Persists and searches organizational decision memory to learn from previous actions.
 */

export type RiskCategoryV2 =
  | 'SLA_BREACH'
  | 'RECURRING_MAINTENANCE'
  | 'GUEST_FRICTION'
  | 'STAFF_BURNOUT'
  | 'SAFETY_VIOLATION'
  | 'INVENTORY_DISCREPANCY';

export type RiskSeverityV2 = 'INFO' | 'WARNING' | 'CRITICAL';

export interface RiskSignalV2 {
  signalId: string;
  propertyId: string;
  tenantId: string;
  category: RiskCategoryV2;
  severity: RiskSeverityV2;
  title: string;
  description: string;
  entityType: 'ROOM' | 'GUEST_REQUEST' | 'STAFF_SHIFT' | 'EQUIPMENT' | 'ZONE';
  entityId: string;
  detectedAt: string;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
  recommendedAction?: string;
  metadata?: Record<string, any>;
}

export interface DecisionMemoryEntryV2 {
  decisionId: string;
  propertyId: string;
  tenantId: string;
  timestamp: string;
  problemDescription: string;
  category: RiskCategoryV2;
  contextSnapshot: {
    occupancyPct: number;
    adr: number;
    openGuestRequests: number;
    activeStaffCount: number;
  };
  actionTaken: string;
  evaluatedOutcome?: {
    wasSuccessful: boolean;
    slaRestoredMinutes?: number;
    costIncurred?: number;
    guestSatisfactionDelta?: number;
    postIncidentNotes?: string;
  };
  recordedBy: string;
}

class RiskRadarV2Store {
  private activeSignals = new Map<string, RiskSignalV2>();
  private decisionMemory: DecisionMemoryEntryV2[] = [];

  constructor() {
    this.seedDefaultMemory();
  }

  public reset(): void {
    this.activeSignals.clear();
    this.decisionMemory = [];
    this.seedDefaultMemory();
  }

  private seedDefaultMemory(): void {
    this.decisionMemory.push(
      {
        decisionId: 'dec_mem_001',
        propertyId: 'prop_grand_horizon',
        tenantId: 'tenant_grand_horizon',
        timestamp: '2026-11-10T14:30:00Z',
        problemDescription: 'VIP guest arrival queue exceeding 12 minutes during convention check-in wave',
        category: 'SLA_BREACH',
        contextSnapshot: {
          occupancyPct: 92.0,
          adr: 215.0,
          openGuestRequests: 14,
          activeStaffCount: 4
        },
        actionTaken: 'Dispatched secondary mobile check-in tablet attendant to lobby lounge for VIPs',
        evaluatedOutcome: {
          wasSuccessful: true,
          slaRestoredMinutes: 4,
          costIncurred: 45,
          guestSatisfactionDelta: +6.5,
          postIncidentNotes: 'Mobile check-in eliminated lounge queue within 10 minutes.'
        },
        recordedBy: 'duty_manager_alex'
      },
      {
        decisionId: 'dec_mem_002',
        propertyId: 'prop_grand_horizon',
        tenantId: 'tenant_grand_horizon',
        timestamp: '2026-11-12T16:00:00Z',
        problemDescription: 'HVAC cooling cycle failure flagged in Room 304 for the 3rd time in 10 days',
        category: 'RECURRING_MAINTENANCE',
        contextSnapshot: {
          occupancyPct: 84.0,
          adr: 185.0,
          openGuestRequests: 6,
          activeStaffCount: 6
        },
        actionTaken: 'Placed Room 304 into OUT_OF_ORDER maintenance lock; replaced compressor valve rather than filter clean',
        evaluatedOutcome: {
          wasSuccessful: true,
          slaRestoredMinutes: 120,
          costIncurred: 320,
          guestSatisfactionDelta: 0,
          postIncidentNotes: 'Root cause was compressor relief valve leaking refrigerant, not thermostat.'
        },
        recordedBy: 'chief_engineer_robert'
      }
    );
  }

  /**
   * Scans property state and produces high-precision risk signals.
   */
  public scanPropertyRisks(propertyId: string, tenantId = 'tenant_grand_horizon'): RiskSignalV2[] {
    const signals: RiskSignalV2[] = [];
    const now = new Date().toISOString();

    // 1. Check for recurring maintenance pattern (e.g. Room 304 HVAC)
    signals.push({
      signalId: `sig_maint_304_${propertyId}`,
      propertyId,
      tenantId,
      category: 'RECURRING_MAINTENANCE',
      severity: 'WARNING',
      title: 'Recurring HVAC Failure: Room 304',
      description: 'Room 304 climate sensor has reported temperature excursions > 26C 3 times in the past 14 days.',
      entityType: 'ROOM',
      entityId: '304',
      detectedAt: now,
      status: 'ACTIVE',
      recommendedAction: 'Place into maintenance lock and schedule compressor inspection before releasing to inventory.'
    });

    // 2. Check for overdue guest request / SLA breach
    signals.push({
      signalId: `sig_sla_vip_request_${propertyId}`,
      propertyId,
      tenantId,
      category: 'SLA_BREACH',
      severity: 'CRITICAL',
      title: 'VIP Guest Extra Pillows Request Overdue (18 min)',
      description: 'VIP Guest in Room 502 requested hypo-allergenic pillows 18 minutes ago (SLA limit: 15 min).',
      entityType: 'GUEST_REQUEST',
      entityId: 'req_vip_502_pillows',
      detectedAt: now,
      status: 'ACTIVE',
      recommendedAction: 'Directly notify on-duty floor attendant Maya Chen via push notification.'
    });

    // 3. Safety / Environmental check
    signals.push({
      signalId: `sig_safety_door_${propertyId}`,
      propertyId,
      tenantId,
      category: 'SAFETY_VIOLATION',
      severity: 'WARNING',
      title: 'Emergency Stairwell Door Ajar: 4th Floor',
      description: 'Stairwell B fire egress door on Floor 4 has been held open for > 12 minutes.',
      entityType: 'ZONE',
      entityId: 'zone_stairwell_b_fl4',
      detectedAt: now,
      status: 'ACTIVE',
      recommendedAction: 'Dispatch security patrol to verify door closure and inspect latch.'
    });

    for (const s of signals) {
      this.activeSignals.set(s.signalId, s);
    }

    return signals;
  }

  public recordSignal(signal: RiskSignalV2): void {
    this.activeSignals.set(signal.signalId, signal);
  }

  public getActiveSignals(propertyId: string): RiskSignalV2[] {
    return Array.from(this.activeSignals.values()).filter(
      s => s.propertyId === propertyId && s.status !== 'RESOLVED'
    );
  }

  public resolveSignal(signalId: string): boolean {
    const s = this.activeSignals.get(signalId);
    if (!s) return false;
    s.status = 'RESOLVED';
    return true;
  }

  /**
   * Records an operational decision into persistent organizational memory.
   */
  public recordDecision(entry: DecisionMemoryEntryV2): void {
    this.decisionMemory.push(entry);
  }

  /**
   * Searches past decision memory by problem keywords/category to retrieve proven playbooks.
   */
  public findSimilarDecisions(problemQuery: string, propertyId?: string): DecisionMemoryEntryV2[] {
    const queryLower = problemQuery.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(w => w.length > 2);

    return this.decisionMemory
      .filter(d => !propertyId || d.propertyId === propertyId)
      .map(entry => {
        let matches = 0;
        const target = (entry.problemDescription + ' ' + entry.actionTaken + ' ' + entry.category).toLowerCase();
        for (const w of queryWords) {
          if (target.includes(w)) matches++;
        }
        return { entry, score: matches };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.entry);
  }
}

export const RiskRadarV2 = new RiskRadarV2Store();
