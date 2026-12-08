// 常用幣別在前；digits 為顯示時的小數位數；symbol 依設計稿用「NT$ 1,360」的寫法
export const CURRENCIES = [
  { code: "TWD", digits: 0, symbol: "NT$" },
  { code: "JPY", digits: 0, symbol: "¥" },
  { code: "KRW", digits: 0, symbol: "₩" },
  { code: "USD", digits: 2, symbol: "US$" },
  { code: "EUR", digits: 2, symbol: "€" },
  { code: "HKD", digits: 2, symbol: "HK$" },
  { code: "CNY", digits: 2, symbol: "CN¥" },
  { code: "THB", digits: 2, symbol: "฿" },
  { code: "VND", digits: 0, symbol: "₫" },
  { code: "SGD", digits: 2, symbol: "S$" },
  { code: "MYR", digits: 2, symbol: "RM" },
  { code: "GBP", digits: 2, symbol: "£" },
  { code: "AUD", digits: 2, symbol: "A$" },
] as const;

export const CURRENCY_CODES: string[] = CURRENCIES.map((c) => c.code);

export function formatMoney(amount: number, currency: string, locale: string) {
  const c = CURRENCIES.find((x) => x.code === currency);
  const n = amount.toLocaleString(locale, { maximumFractionDigits: c?.digits ?? 2 });
  return `${c?.symbol ?? currency} ${n}`;
}

/** 多種幣別分開加總：[["TWD", 1360], ["JPY", 980]]，筆數多的幣別在前 */
export function totalsByCurrency(rows: { amount: number; currency: string }[]): [string, number][] {
  const sum = new Map<string, number>();
  const count = new Map<string, number>();
  for (const r of rows) {
    sum.set(r.currency, (sum.get(r.currency) ?? 0) + r.amount);
    count.set(r.currency, (count.get(r.currency) ?? 0) + 1);
  }
  return [...sum.entries()].sort((a, b) => (count.get(b[0]) ?? 0) - (count.get(a[0]) ?? 0));
}

export const formatTotals = (rows: { amount: number; currency: string }[], locale: string, fallback = "TWD") => {
  const t = totalsByCurrency(rows);
  return t.length ? t.map(([c, v]) => formatMoney(v, c, locale)).join("\n") : formatMoney(0, fallback, locale);
};
