// AI HOTEL OS — PHASE 8
// International Commerce & Multi-Currency Engine: FX Provenance & Financial Integrity

export interface FxRateRecord {
  sourceCurrency: string;
  targetCurrency: string;
  exchangeRate: number;
  sourceProvider: 'ECB' | 'OANDA' | 'FIXED_CONTRACT';
  effectiveDate: string; // YYYY-MM-DD
}

export interface ConvertedAmount {
  originalAmountCents: number;
  sourceCurrency: string;
  convertedAmountCents: number;
  targetCurrency: string;
  exchangeRate: number;
  fxSource: string;
  effectiveDate: string;
}

export class InternationalCommerceService {
  private static fxRates: Map<string, FxRateRecord> = new Map(); // `${src}_${tgt}_${date}` -> rate

  public static reset(): void {
    this.fxRates.clear();
  }

  /**
   * Registers an immutable daily FX rate
   */
  public static registerFxRate(record: FxRateRecord): void {
    const key = `${record.sourceCurrency.toUpperCase()}_${record.targetCurrency.toUpperCase()}_${record.effectiveDate}`;
    this.fxRates.set(key, record);
  }

  /**
   * Converts amount using immutable FX rate with provenance
   */
  public static convertCurrency(params: {
    amountCents: number;
    sourceCurrency: string;
    targetCurrency: string;
    effectiveDate: string;
  }): ConvertedAmount {
    const src = params.sourceCurrency.toUpperCase();
    const tgt = params.targetCurrency.toUpperCase();

    if (src === tgt) {
      return {
        originalAmountCents: params.amountCents,
        sourceCurrency: src,
        convertedAmountCents: params.amountCents,
        targetCurrency: tgt,
        exchangeRate: 1.0,
        fxSource: 'PARITY',
        effectiveDate: params.effectiveDate,
      };
    }

    const key = `${src}_${tgt}_${params.effectiveDate}`;
    const rateRecord = this.fxRates.get(key);
    if (!rateRecord) {
      throw new Error(`FX Rate Error: No certified rate found for ${src} -> ${tgt} on ${params.effectiveDate}.`);
    }

    const converted = Math.round(params.amountCents * rateRecord.exchangeRate);
    return {
      originalAmountCents: params.amountCents,
      sourceCurrency: src,
      convertedAmountCents: converted,
      targetCurrency: tgt,
      exchangeRate: rateRecord.exchangeRate,
      fxSource: rateRecord.sourceProvider,
      effectiveDate: rateRecord.effectiveDate,
    };
  }

  /**
   * Determines currency precision (e.g. JPY has 0 decimals, USD/EUR has 2 decimals)
   */
  public static getCurrencyDecimals(currency: string): number {
    const zeroDecimalCurrencies = ['JPY', 'KRW', 'VND', 'CLP', 'PYG'];
    return zeroDecimalCurrencies.includes(currency.toUpperCase()) ? 0 : 2;
  }
}
