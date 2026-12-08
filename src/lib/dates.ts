// 日期都用當地時間的字串（YYYY-MM-DD / YYYY-MM-DDTHH:mm），避免時區換算造成跨日
const pad = (n: number) => String(n).padStart(2, "0");

export const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toDateTimeStr = (d: Date) => `${toDateStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const nowLocal = () => toDateTimeStr(new Date());

export type RangeKey = "thisMonth" | "lastMonth" | "thisWeek" | "lastWeek" | "custom";
export interface DateRange {
  from: string; // 含
  to: string; // 含
}

/** 週一為一週的第一天 */
export function presetRange(key: Exclude<RangeKey, "custom">, today = new Date()): DateRange {
  const y = today.getFullYear();
  const m = today.getMonth();
  if (key === "thisMonth") return { from: toDateStr(new Date(y, m, 1)), to: toDateStr(new Date(y, m + 1, 0)) };
  if (key === "lastMonth") return { from: toDateStr(new Date(y, m - 1, 1)), to: toDateStr(new Date(y, m, 0)) };
  const dow = (today.getDay() + 6) % 7; // 週一 = 0
  const monday = new Date(y, m, today.getDate() - dow - (key === "lastWeek" ? 7 : 0));
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return { from: toDateStr(monday), to: toDateStr(sunday) };
}

export const inRange = (dateTime: string, r: DateRange) => {
  const d = dateTime.slice(0, 10);
  return d >= r.from && d <= r.to;
};

export function formatDay(date: string, locale: string) {
  const [y, mo, d] = date.split("-").map(Number);
  return new Date(y!, mo! - 1, d!).toLocaleDateString(locale, { month: "short", day: "numeric", weekday: "short" });
}

/** 旅程第幾天（從 1 開始） */
export function dayNumber(tripStart: string, date: string) {
  const a = new Date(`${tripStart}T00:00`);
  const b = new Date(`${date.slice(0, 10)}T00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
}

const parseDate = (date: string) => {
  const [y, mo, d] = date.slice(0, 10).split("-").map(Number);
  return new Date(y!, mo! - 1, d!);
};

/** 設計稿的日期寫法：2026 / 12 / 07 */
export const slashDate = (date: string) => date.slice(0, 10).replaceAll("-", " / ");
/** 12 / 07 · 週一 */
export const slashDay = (date: string, locale: string) =>
  `${date.slice(5, 7)} / ${date.slice(8, 10)} · ${parseDate(date).toLocaleDateString(locale, { weekday: "short" })}`;
export const weekday = (date: string, locale: string) => parseDate(date).toLocaleDateString(locale, { weekday: "short" });

export const addDays = (date: string, n: number) => {
  const d = parseDate(date);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};

/** 區間內（最多到今天）有幾天，用來算日均 */
export function daysElapsed(r: DateRange, today = toDateStr(new Date())) {
  const end = r.to < today ? r.to : today;
  if (end < r.from) return 1;
  return Math.round((parseDate(end).getTime() - parseDate(r.from).getTime()) / 86400000) + 1;
}

/** 旅程日期區間：2026 / 11 / 28 — 11 / 29（同年省略年份） */
export function slashRange(from: string, to: string) {
  if (from === to) return slashDate(from);
  const tail = from.slice(0, 4) === to.slice(0, 4) ? to.slice(5).replace("-", " / ") : slashDate(to);
  return `${slashDate(from)} — ${tail}`;
}
