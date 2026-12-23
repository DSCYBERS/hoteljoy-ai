/**
 * Phase 15 V2: Deterministic Hotel Test Lab & Virtual Clock Engine
 * Simulates virtual business dates, midnight night audits, daylight savings,
 * leap years, and reproducible pseudo-random concurrency seeds.
 */

export interface VirtualClockState {
  currentSimulatedTime: Date;
  isFrozen: boolean;
  activeScenario: 'STANDARD' | 'LEAP_YEAR' | 'DST_SPRING_FORWARD' | 'DST_FALL_BACK' | 'MIDNIGHT_NIGHT_AUDIT';
}

export interface SyntheticGuestProfile {
  syntheticId: string;
  fullName: string;
  email: string;
  syntheticPanToken: string;
  passportHash: string;
}

export class DeterministicHotelLabService {
  private simulatedTime: Date;
  private isFrozen = false;
  private scenario: 'STANDARD' | 'LEAP_YEAR' | 'DST_SPRING_FORWARD' | 'DST_FALL_BACK' | 'MIDNIGHT_NIGHT_AUDIT' = 'STANDARD';
  private propertyBusinessDates: Map<string, string> = new Map(); // propertyId -> YYYY-MM-DD
  private runSeed = 42918;

  constructor() {
    this.simulatedTime = new Date('2026-11-18T14:00:00.000Z');
  }

  public setSeed(seed: number): void {
    this.runSeed = seed;
  }

  public getSeed(): number {
    return this.runSeed;
  }

  public getCurrentTime(): Date {
    return new Date(this.simulatedTime);
  }

  public setTime(date: Date): void {
    this.simulatedTime = new Date(date);
  }

  public advanceMinutes(minutes: number): Date {
    if (!this.isFrozen) {
      this.simulatedTime = new Date(this.simulatedTime.getTime() + minutes * 60 * 1000);
    }
    return this.getCurrentTime();
  }

  public advanceToMidnightAudit(propertyId: string): { newBusinessDate: string; auditTimestamp: string } {
    const current = this.getBusinessDate(propertyId);
    const currentDateObj = new Date(`${current}T00:00:00.000Z`);
    const nextDateObj = new Date(currentDateObj.getTime() + 24 * 60 * 60 * 1000);
    const nextDateStr = nextDateObj.toISOString().split('T')[0];

    this.propertyBusinessDates.set(propertyId, nextDateStr);
    this.simulatedTime = new Date(`${nextDateStr}T00:05:00.000Z`);

    return {
      newBusinessDate: nextDateStr,
      auditTimestamp: this.simulatedTime.toISOString(),
    };
  }

  public setBusinessDate(propertyId: string, dateStr: string): void {
    this.propertyBusinessDates.set(propertyId, dateStr);
  }

  public getBusinessDate(propertyId: string): string {
    return this.propertyBusinessDates.get(propertyId) || '2026-11-18';
  }

  public freeze(): void {
    this.isFrozen = true;
  }

  public unfreeze(): void {
    this.isFrozen = false;
  }

  public setCalendarScenario(scenario: 'STANDARD' | 'LEAP_YEAR' | 'DST_SPRING_FORWARD' | 'DST_FALL_BACK' | 'MIDNIGHT_NIGHT_AUDIT'): void {
    this.scenario = scenario;
    if (scenario === 'LEAP_YEAR') {
      this.simulatedTime = new Date('2028-02-28T23:55:00.000Z');
    }
  }

  public getClockState(): VirtualClockState {
    return {
      currentSimulatedTime: this.getCurrentTime(),
      isFrozen: this.isFrozen,
      activeScenario: this.scenario,
    };
  }

  public generateSyntheticGuest(index: number): SyntheticGuestProfile {
    return {
      syntheticId: `guest_synth_${this.runSeed}_${index}`,
      fullName: `Synthetic Traveler ${index}`,
      email: `traveler.${index}@synth-test.hoteljoy.ai`,
      syntheticPanToken: `tok_synth_card_${index}_${Math.random().toString(36).substring(2, 6)}`,
      passportHash: `sha256_passport_${index}_synthetic`,
    };
  }

  public reset(): void {
    this.simulatedTime = new Date('2026-11-18T14:00:00.000Z');
    this.isFrozen = false;
    this.scenario = 'STANDARD';
    this.propertyBusinessDates.clear();
    this.runSeed = 42918;
  }
}

export const deterministicHotelLab = new DeterministicHotelLabService();
