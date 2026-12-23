// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Direct Booking Conversion Intelligence & A/B Experimentation Engine
import * as crypto from 'crypto';

export type FunnelEventType =
  | 'PROPERTY_VIEWED'
  | 'DATES_SELECTED'
  | 'AVAILABILITY_SEARCHED'
  | 'ROOM_SELECTED'
  | 'RATE_SELECTED'
  | 'CHECKOUT_STARTED'
  | 'CHECKOUT_VALIDATION_FAILED'
  | 'BOOKING_CONFIRMED'
  | 'CHECKOUT_ABANDONED';

export interface FunnelEventRecord {
  id: string;
  organizationId: string;
  propertyId: string;
  eventType: FunnelEventType;
  sessionId: string;
  deviceType: 'DESKTOP' | 'MOBILE' | 'TABLET';
  occurredAt: string;
}

export interface AbVariant {
  id: string; // e.g. "A" (Control), "B" (Test)
  name: string;
  trafficWeight: number; // e.g. 0.5
}

export interface AbExperiment {
  id: string;
  organizationId: string;
  propertyId?: string;
  name: string;
  hypothesis: string;
  primaryMetric: string;
  guardrailMetric?: string;
  variants: AbVariant[];
  status: 'DRAFT' | 'RUNNING' | 'COMPLETED' | 'TERMINATED';
  createdAt: string;
}

export interface AbExposure {
  experimentId: string;
  visitorId: string;
  variantId: string;
  hasConverted: boolean;
  conversionValueCents: number;
}

export class ConversionIntelligenceService {
  private static events: FunnelEventRecord[] = [];
  private static experiments: Map<string, AbExperiment> = new Map();
  private static exposures: Map<string, AbExposure> = new Map(); // `${experimentId}_${visitorId}` -> exposure

  static trackFunnelEvent(event: {
    organizationId: string;
    propertyId: string;
    eventType: FunnelEventType;
    sessionId: string;
    deviceType?: 'DESKTOP' | 'MOBILE' | 'TABLET';
  }): FunnelEventRecord {
    const record: FunnelEventRecord = {
      id: `fnl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      organizationId: event.organizationId,
      propertyId: event.propertyId,
      eventType: event.eventType,
      sessionId: event.sessionId,
      deviceType: event.deviceType || 'DESKTOP',
      occurredAt: new Date().toISOString(),
    };
    this.events.push(record);
    return record;
  }

  static getFunnelDropoff(propertyId: string): Record<FunnelEventType, number> {
    const counts: Record<FunnelEventType, number> = {
      PROPERTY_VIEWED: 0,
      DATES_SELECTED: 0,
      AVAILABILITY_SEARCHED: 0,
      ROOM_SELECTED: 0,
      RATE_SELECTED: 0,
      CHECKOUT_STARTED: 0,
      CHECKOUT_VALIDATION_FAILED: 0,
      BOOKING_CONFIRMED: 0,
      CHECKOUT_ABANDONED: 0,
    };

    for (const ev of this.events) {
      if (ev.propertyId === propertyId) {
        counts[ev.eventType] = (counts[ev.eventType] || 0) + 1;
      }
    }
    return counts;
  }

  static createExperiment(params: {
    organizationId: string;
    propertyId?: string;
    name: string;
    hypothesis: string;
    primaryMetric: string;
    guardrailMetric?: string;
    variants: AbVariant[];
  }): AbExperiment {
    const id = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const experiment: AbExperiment = {
      id,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      name: params.name,
      hypothesis: params.hypothesis,
      primaryMetric: params.primaryMetric,
      guardrailMetric: params.guardrailMetric,
      variants: params.variants,
      status: 'RUNNING',
      createdAt: new Date().toISOString(),
    };
    this.experiments.set(id, experiment);
    return experiment;
  }

  /**
   * Deterministically assigns visitor to a variant using SHA-256 hash.
   */
  static assignVariant(experimentId: string, visitorId: string): string {
    const exp = this.experiments.get(experimentId);
    if (!exp || exp.status !== 'RUNNING') throw new Error('Experiment not found or not active');

    const key = `${experimentId}_${visitorId}`;
    const existing = this.exposures.get(key);
    if (existing) return existing.variantId;

    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const bucket = parseInt(hash.slice(0, 8), 16) % 100; // 0-99

    let accumulated = 0;
    let chosenVariant = exp.variants[0].id;
    for (const v of exp.variants) {
      accumulated += v.trafficWeight * 100;
      if (bucket < accumulated) {
        chosenVariant = v.id;
        break;
      }
    }

    const exposure: AbExposure = {
      experimentId,
      visitorId,
      variantId: chosenVariant,
      hasConverted: false,
      conversionValueCents: 0,
    };
    this.exposures.set(key, exposure);
    return chosenVariant;
  }

  static recordConversion(experimentId: string, visitorId: string, valueCents = 0): boolean {
    const key = `${experimentId}_${visitorId}`;
    const exp = this.exposures.get(key);
    if (!exp) return false;

    exp.hasConverted = true;
    exp.conversionValueCents += valueCents;
    this.exposures.set(key, exp);
    return true;
  }

  static getExperimentResults(experimentId: string): Record<string, { exposures: number; conversions: number; conversionRate: number }> {
    const exp = this.experiments.get(experimentId);
    if (!exp) throw new Error('Experiment not found');

    const results: Record<string, { exposures: number; conversions: number; conversionRate: number }> = {};
    for (const v of exp.variants) {
      results[v.id] = { exposures: 0, conversions: 0, conversionRate: 0 };
    }

    for (const exposure of this.exposures.values()) {
      if (exposure.experimentId === experimentId && results[exposure.variantId]) {
        results[exposure.variantId].exposures++;
        if (exposure.hasConverted) {
          results[exposure.variantId].conversions++;
        }
      }
    }

    for (const vid in results) {
      const r = results[vid];
      r.conversionRate = r.exposures > 0 ? Number(((r.conversions / r.exposures) * 100).toFixed(2)) : 0;
    }

    return results;
  }

  static reset(): void {
    this.events = [];
    this.experiments.clear();
    this.exposures.clear();
  }
}
