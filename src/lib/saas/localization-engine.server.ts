// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Global Localization & Multi-Currency Settlement Engine
// Handles minor units across zero-decimal, 2-decimal and 3-decimal world currencies

export interface CurrencyConfig {
  code: string;
  minorUnits: number; // e.g. 2 for USD, 0 for JPY, 3 for BHD
  symbol: string;
  name: string;
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyConfig> = {
  USD: { code: 'USD', minorUnits: 2, symbol: '$', name: 'US Dollar' },
  EUR: { code: 'EUR', minorUnits: 2, symbol: '€', name: 'Euro' },
  GBP: { code: 'GBP', minorUnits: 2, symbol: '£', name: 'British Pound' },
  INR: { code: 'INR', minorUnits: 2, symbol: '₹', name: 'Indian Rupee' },
  AED: { code: 'AED', minorUnits: 2, symbol: 'AED', name: 'UAE Dirham' },
  JPY: { code: 'JPY', minorUnits: 0, symbol: '¥', name: 'Japanese Yen' },
  BHD: { code: 'BHD', minorUnits: 3, symbol: 'BD', name: 'Bahraini Dinar' },
  KWD: { code: 'KWD', minorUnits: 3, symbol: 'KD', name: 'Kuwaiti Dinar' },
};

export interface FxRateRecord {
  pair: string; // e.g. "USD_INR"
  rate: number; // e.g. 84.50
  source: string; // e.g. "ECB_REFERENCE", "CENTRAL_BANK"
  effectiveAt: string;
}

export class LocalizationEngineService {
  private static fxRates: Map<string, FxRateRecord> = new Map();

  static setExchangeRate(base: string, quote: string, rate: number, source = 'CANONICAL_FX_FEED'): FxRateRecord {
    const pair = `${base.toUpperCase()}_${quote.toUpperCase()}`;
    const record: FxRateRecord = {
      pair,
      rate,
      source,
      effectiveAt: new Date().toISOString(),
    };
    this.fxRates.set(pair, record);
    return record;
  }

  static getMinorUnits(currencyCode: string): number {
    return SUPPORTED_CURRENCIES[currencyCode.toUpperCase()]?.minorUnits ?? 2;
  }

  /**
   * Formats integer minor units into standard display string according to currency rules.
   */
  static formatCurrency(amountMinor: number, currencyCode: string): string {
    const curr = SUPPORTED_CURRENCIES[currencyCode.toUpperCase()] || { symbol: currencyCode, minorUnits: 2 };
    if (curr.minorUnits === 0) {
      return `${curr.symbol} ${amountMinor.toLocaleString()}`;
    }
    const divisor = Math.pow(10, curr.minorUnits);
    const major = (amountMinor / divisor).toFixed(curr.minorUnits);
    return `${curr.symbol} ${Number(major).toLocaleString(undefined, { minimumFractionDigits: curr.minorUnits })}`;
  }

  /**
   * Converts minor units from source currency to target currency using documented rates.
   */
  static convertCurrency(params: {
    amountMinor: number;
    fromCurrency: string;
    toCurrency: string;
  }): { convertedAmountMinor: number; rateUsed: number; fxSource: string } {
    const from = params.fromCurrency.toUpperCase();
    const to = params.toCurrency.toUpperCase();

    if (from === to) {
      return { convertedAmountMinor: params.amountMinor, rateUsed: 1.0, fxSource: 'SAME_CURRENCY' };
    }

    const pair = `${from}_${to}`;
    const fx = this.fxRates.get(pair);
    if (!fx) {
      throw new Error(`Undocumented FX Rate Exception: No exchange rate registered for ${pair}. Authoritative conversion blocked.`);
    }

    const fromDecimals = this.getMinorUnits(from);
    const toDecimals = this.getMinorUnits(to);

    const fromMajor = params.amountMinor / Math.pow(10, fromDecimals);
    const toMajor = fromMajor * fx.rate;
    const convertedMinor = Math.round(toMajor * Math.pow(10, toDecimals));

    return {
      convertedAmountMinor: convertedMinor,
      rateUsed: fx.rate,
      fxSource: fx.source,
    };
  }

  static reset(): void {
    this.fxRates.clear();
  }
}
