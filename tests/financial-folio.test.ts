import { describe, it, expect } from 'vitest';
import { calculateHospitalityGst, calculateNights, formatMinorUnits } from '../packages/shared/src/index';

describe('Financial Arithmetic & Folio Integrity', () => {
  it('calculates 0% GST for room rate <= ₹1,000 (100,000 cents/paise)', () => {
    const rateCents = 90000n; // ₹900.00
    const result = calculateHospitalityGst(rateCents);
    expect(result.taxRatePercent).toBe(0);
    expect(result.taxAmountCents).toBe(0n);
    expect(result.totalWithTaxCents).toBe(90000n);
  });

  it('calculates 12% GST for standard room rate between ₹1,001 and ₹7,500', () => {
    const rateCents = 350000n; // ₹3,500.00
    const result = calculateHospitalityGst(rateCents);
    expect(result.taxRatePercent).toBe(12);
    expect(result.taxAmountCents).toBe(42000n); // ₹420.00
    expect(result.totalWithTaxCents).toBe(392000n); // ₹3,920.00
  });

  it('calculates 18% GST for luxury room rate > ₹7,500', () => {
    const rateCents = 1000000n; // ₹10,000.00
    const result = calculateHospitalityGst(rateCents);
    expect(result.taxRatePercent).toBe(18);
    expect(result.taxAmountCents).toBe(180000n); // ₹1,800.00
    expect(result.totalWithTaxCents).toBe(1180000n); // ₹11,800.00
  });

  it('correctly calculates stay nights with exclusive checkout date', () => {
    const nights = calculateNights('2026-12-01', '2026-12-05');
    expect(nights).toBe(4);
  });

  it('formats minor units accurately without floating-point drift', () => {
    const formatted = formatMinorUnits(1234567n, 'INR');
    expect(formatted).toContain('12,345.67');
  });
});
