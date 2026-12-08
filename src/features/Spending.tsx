import { useMemo, useState, type ReactNode } from "react";
import { findCategory, useCategories } from "../data/categories";
import type { Expense } from "../data/db";
import { useI18n } from "../i18n";
import { daysElapsed, slashDay, type DateRange } from "../lib/dates";
import { formatMoney, totalsByCurrency } from "../lib/money";
import { PieChart } from "./PieChart";

/** 區塊標題列：左標題、右小字 */
export function SectionHead({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-line py-1">
      <h2 className="text-base font-semibold">{title}</h2>
      {aside && <span className="font-mono text-label text-muted tabular-nums">{aside}</span>}
    </div>
  );
}

/** 一筆花費（橫線紙上的一行） */
export function ExpenseLine({ e, onClick, showDate }: { e: Expense; onClick: () => void; showDate?: boolean }) {
  const { locale } = useI18n();
  const cat = findCategory(useCategories(), e.category);
  return (
    <li>
      <button className="flex w-full items-baseline justify-between gap-2 border-b border-rule py-2 text-left active:bg-card/50" onClick={onClick}>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-body">{e.note || cat.name}</span>
          <span className="flex items-center gap-1 truncate font-mono text-label text-muted tabular-nums">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: cat.color }} />
            {showDate ? `${e.spentAt.slice(5, 10).replace("-", "/")} ` : ""}
            {e.spentAt.slice(11, 16)} · {cat.name}
            {e.place ? ` · ${e.place}` : ""}
          </span>
        </span>
        <span className="mono-money shrink-0 text-wine">{formatMoney(e.amount, e.currency, locale)}</span>
      </button>
    </li>
  );
}

/**
 * 回顧：總額卡片＋分類圓餅圖＋每日小結。
 * 不做匯率換算，不同幣別不能加在一起：有多種幣別時可切換。
 */
export function SpendingBreakdown({ expenses, range, emptyText }: { expenses: Expense[]; range: DateRange; emptyText: string }) {
  const { t, locale } = useI18n();
  const cats = useCategories();
  const currencies = useMemo(() => totalsByCurrency(expenses).map(([c]) => c), [expenses]);
  const [picked, setPicked] = useState<string | null>(null);
  const currency = picked && currencies.includes(picked) ? picked : (currencies[0] ?? "TWD");
  const rows = expenses.filter((e) => e.currency === currency);
  const total = rows.reduce((s, e) => s + e.amount, 0);
  const avg = total / daysElapsed(range);

  const byCat = new Map<string, number>();
  for (const e of rows) {
    const id = findCategory(cats, e.category).id;
    byCat.set(id, (byCat.get(id) ?? 0) + e.amount);
  }
  const slices = [...byCat.entries()]
    .map(([id, value]) => ({ cat: findCategory(cats, id), value }))
    .sort((a, b) => b.value - a.value);

  const byDay = new Map<string, Expense[]>();
  for (const e of rows) byDay.set(e.spentAt.slice(0, 10), [...(byDay.get(e.spentAt.slice(0, 10)) ?? []), e]);
  const days = [...byDay.entries()].sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <>
      {currencies.length > 1 && (
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {currencies.map((c) => (
            <button key={c} className={c === currency ? "chip-on" : "chip"} onClick={() => setPicked(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
      <article className="card grid grid-cols-2 gap-4 p-4">
        <div className="flex flex-col gap-1">
          <span className="text-label font-medium text-muted">{t("totalSpent")}</span>
          <span className="mono-money text-wine">{formatMoney(total, currency, locale)}</span>
        </div>
        <div className="flex flex-col gap-1 border-l border-rule pl-4">
          <span className="text-label font-medium text-muted">{t("stats")}</span>
          <span className="font-mono text-label tabular-nums">{t("statsLine", { n: rows.length, avg: formatMoney(Math.round(avg), currency, locale) })}</span>
        </div>
      </article>

      <section className="flex flex-col gap-2">
        <SectionHead title={t("categoryRatio")} />
        {rows.length === 0 ? (
          <p className="py-6 text-center text-body-sm text-muted">{emptyText}</p>
        ) : (
          <div className="card flex items-center gap-4 p-4">
            <div className="h-28 w-28 shrink-0">
              <PieChart label={t("categoryRatio")} slices={slices.map((s) => ({ key: s.cat.id, value: s.value, color: s.cat.color }))} />
            </div>
            <ul className="flex min-w-0 flex-1 flex-col gap-1">
              {slices.map((s) => (
                <li key={s.cat.id} className="flex flex-wrap items-center justify-between gap-x-2">
                  <span className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.cat.color }} />
                    <span className="text-body-sm whitespace-nowrap">{s.cat.name}</span>
                  </span>
                  <span className="ml-auto font-mono text-label text-muted tabular-nums">
                    {formatMoney(s.value, currency, locale)} ({Math.round((s.value / total) * 100)}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {days.length > 0 && (
        <section className="flex flex-col gap-1">
          <SectionHead title={t("dailySummary")} />
          <ul className="flex flex-col">
            {days.map(([day, list]) => (
              <li key={day} className="flex items-baseline justify-between gap-2 border-b border-rule py-2">
                <span className="flex items-baseline gap-2">
                  <span className="font-mono text-label tabular-nums">{slashDay(day, locale)}</span>
                  <span className="text-body-sm text-muted">{t("entries", { n: list.length })}</span>
                </span>
                <span className="mono-money text-wine">
                  {formatMoney(
                    list.reduce((s, e) => s + e.amount, 0),
                    currency,
                    locale,
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
