export type CurrencyCode =
  | "USD"
  | "INR"
  | "EUR"
  | "GBP"
  | "JPY"
  | "AUD"
  | "CAD"
  | "SGD"
  | "AED";

export const DEFAULT_CURRENCY: CurrencyCode = "USD";

export const SUPPORTED_CURRENCIES: Array<{ code: CurrencyCode; label: string }> = [
  { code: "USD", label: "US Dollar" },
  { code: "INR", label: "Indian Rupee" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British Pound" },
  { code: "JPY", label: "Japanese Yen" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "SGD", label: "Singapore Dollar" },
  { code: "AED", label: "UAE Dirham" },
];

const USD_TO_CURRENCY_RATE: Record<CurrencyCode, number> = {
  USD: 1,
  INR: 83,
  EUR: 0.92,
  GBP: 0.78,
  JPY: 151,
  AUD: 1.52,
  CAD: 1.36,
  SGD: 1.34,
  AED: 3.67,
};

const INR_TO_USD = 1 / USD_TO_CURRENCY_RATE.INR;

export function normalizeCurrency(code: string | null | undefined): CurrencyCode {
  if (!code) {
    return DEFAULT_CURRENCY;
  }

  const upper = code.toUpperCase();
  return SUPPORTED_CURRENCIES.some((item) => item.code === upper)
    ? (upper as CurrencyCode)
    : DEFAULT_CURRENCY;
}

export function convertFromUSD(amount: number, currency: CurrencyCode): number {
  return amount * USD_TO_CURRENCY_RATE[currency];
}

export function convertFromINR(amount: number, currency: CurrencyCode): number {
  return convertFromUSD(amount * INR_TO_USD, currency);
}

export function convertToUSD(amount: number, currency: CurrencyCode): number {
  return amount / USD_TO_CURRENCY_RATE[currency];
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(amount);
}

export function formatMoneyFromUSD(amount: number, currency: CurrencyCode): string {
  return formatMoney(convertFromUSD(amount, currency), currency);
}

export function formatMoneyFromINR(amount: number, currency: CurrencyCode): string {
  return formatMoney(convertFromINR(amount, currency), currency);
}
