/* Currency exchange — real conversion applied everywhere amounts render.
 * Base currency of all store figures is USD; every display converts through
 * the active rate. The active currency is module state so the pure `fmt*`
 * helpers stay call-compatible across the app. */

export type CurrencyCode = "USD" | "BDT" | "EUR" | "GBP" | "INR" | "AED" | "SAR" | "JPY";

export interface CurrencyMeta {
  code: CurrencyCode;
  /** Native symbol, drawn before (or after, see `suffix`) the amount. */
  symbol: string;
  name: string;
  /** Units of this currency per 1 USD. */
  rate: number;
  /** Decimals used for everyday amounts. */
  decimals: number;
  /** Symbol drawn after the amount (Arabic-language conventions). */
  suffix?: boolean;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: "USD", symbol: "$", name: "US Dollar", rate: 1, decimals: 2 },
  BDT: { code: "BDT", symbol: "৳", name: "Bangladeshi Taka", rate: 122, decimals: 2 },
  EUR: { code: "EUR", symbol: "€", name: "Euro", rate: 0.92, decimals: 2 },
  GBP: { code: "GBP", symbol: "£", name: "British Pound", rate: 0.78, decimals: 2 },
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee", rate: 87.4, decimals: 2 },
  AED: { code: "AED", symbol: "د.إ", name: "UAE Dirham", rate: 3.67, decimals: 2, suffix: true },
  SAR: { code: "SAR", symbol: "﷼", name: "Saudi Riyal", rate: 3.75, decimals: 2, suffix: true },
  JPY: { code: "JPY", symbol: "¥", name: "Japanese Yen", rate: 155.2, decimals: 0 },
};

export const CURRENCY_LIST = Object.values(CURRENCIES);

let activeCurrency: CurrencyCode = "USD";

/** Sets the currency every `fmt*` helper converts with. Called by the store. */
export function setActiveCurrency(code: CurrencyCode) {
  if (code in CURRENCIES) activeCurrency = code;
}

export function getActiveCurrency(): CurrencyMeta {
  return CURRENCIES[activeCurrency];
}

/** Converts a USD amount into the active currency. */
export function convertFromUsd(usd: number): number {
  return usd * getActiveCurrency().rate;
}

/** Converts an amount FROM any currency back into USD. */
export function convertToUsd(amount: number, code: CurrencyCode): number {
  return amount / CURRENCIES[code].rate;
}

/** Number-only formatting in the active currency (no symbol). */
export function fmtAmount(usd: number, decimals?: number): string {
  const meta = getActiveCurrency();
  const d = decimals ?? meta.decimals;
  const value = usd * meta.rate;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

/** Full formatting with symbol, position-aware (e.g. $10.00 / 1,220.00৳). */
export function fmtWithSymbol(usd: number, decimals?: number): string {
  const meta = getActiveCurrency();
  const body = fmtAmount(usd, decimals);
  return meta.suffix ? `${body}${meta.symbol}` : `${meta.symbol}${body}`;
}
