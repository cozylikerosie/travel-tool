import { ArrowRight, Camera, ChevronLeft, ChevronRight, NotebookPen, Table2 } from "lucide-react";
import { useState } from "react";
import { go } from "../app/router";
import { useCategories } from "../data/categories";
import type { Expense } from "../data/db";
import { useExpenses } from "../data/hooks";
import { newId, saveExpense } from "../data/repo";
import { useI18n } from "../i18n";
import { addDays, slashDate, toDateStr, weekday } from "../lib/dates";
import { CURRENCY_CODES, formatTotals } from "../lib/money";
import { ExpenseForm, type ExpenseDraft } from "./ExpenseForm";
import { ExportSheet } from "./ExportSheet";
import { ExpenseLine, SectionHead } from "./Spending";

const recall = (k: string, d: string) => {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
};

/** 日常記帳頁（設計稿 P.01）：某一天的明細＋快速記一筆 */
export function LedgerPage() {
  const { t, locale } = useI18n();
  const all = useExpenses();
  const cats = useCategories();
  const today = toDateStr(new Date());
  const [day, setDay] = useState(today);
  const [editing, setEditing] = useState<Expense | ExpenseDraft | null>(null);

  const [exporting, setExporting] = useState(false);

  // 快速記帳
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(() => recall("lastCurrency", "TWD"));
  const [category, setCategory] = useState("food");

  const daily = (all ?? []).filter((e) => !e.tripId);
  const dayRows = daily.filter((e) => e.spentAt.startsWith(day)).sort((a, b) => a.spentAt.localeCompare(b.spentAt));
  const monthRows = daily.filter((e) => e.spentAt.startsWith(day.slice(0, 7)));

  const spentAtFor = () => `${day}T${new Date().toTimeString().slice(0, 5)}`;

  async function quickAdd() {
    const value = Number(amount.replace(/,/g, ""));
    if (!(value > 0)) return;
    await saveExpense({
      id: newId(),
      tripId: null,
      amount: value,
      currency,
      category,
      payment: recall("lastPayment", "cash"),
      spentAt: spentAtFor(),
      note: item.trim(),
      place: "",
      lat: null,
      lng: null,
      photoId: null,
    });
    try {
      localStorage.setItem("lastCurrency", currency);
    } catch {
      /* ignore */
    }
    setItem("");
    setAmount("");
  }

  const openDetails = () =>
    setEditing({ note: item, amount, currency, category, spentAt: spentAtFor() });

  return (
    <>
      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-center gap-1">
            <button className="-ml-2 p-1 text-muted" aria-label={t("prevDay")} onClick={() => setDay(addDays(day, -1))}>
              <ChevronLeft size={18} />
            </button>
            <h1 className="font-serif text-2xl font-semibold">{slashDate(day)}</h1>
            {day < today && (
              <button className="p-1 text-muted" aria-label={t("nextDay")} onClick={() => setDay(addDays(day, 1))}>
                <ChevronRight size={18} />
              </button>
            )}
          </div>
          <button className="text-label font-medium text-muted" onClick={() => setDay(today)}>
            {weekday(day, locale)}
            {day === today ? ` · ${t("today")}` : ""}
          </button>
        </div>

        <article className="card grid grid-cols-2 gap-4 p-4">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-label font-medium text-muted">{day === today ? t("todaySpent") : t("daySpent")}</span>
            <span className="mono-money break-words whitespace-pre-line text-wine">{formatTotals(dayRows, locale, currency)}</span>
          </div>
          <button className="flex min-w-0 flex-col gap-1 rounded-sm border-l border-rule pl-4 text-left hover:opacity-80" onClick={() => go("/review")}>
            <span className="flex w-full items-center justify-between gap-1">
              <span className="text-label font-medium text-muted">{t("monthTotal")}</span>
              <span className="inline-flex items-center gap-0.5 text-label font-medium text-wine">
                {t("review")} <ArrowRight size={13} />
              </span>
            </span>
            <span className="mono-money break-words whitespace-pre-line">{formatTotals(monthRows, locale, currency)}</span>
          </button>
        </article>
        <button className="btn-ghost w-full" onClick={() => setExporting(true)}>
          <Table2 size={18} className="text-teal" /> {t("exportTable")}
        </button>
      </section>

      <section aria-label={t("dayDetail")} className="flex flex-col gap-1">
        <SectionHead title={day === today ? t("todayDetail") : t("dayDetail")} aside={t("entries", { n: dayRows.length })} />
        <ul className="flex flex-col">
          {dayRows.map((e) => (
            <ExpenseLine key={e.id} e={e} onClick={() => setEditing(e)} />
          ))}
        </ul>
      </section>

      {/* 快速記一筆 */}
      <section className="mt-auto pt-4">
        <form
          className="card flex flex-col gap-3 p-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            void quickAdd();
          }}
        >
          <div className="grid grid-cols-2 items-end gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-label font-medium text-muted">{t("itemLabel")}</span>
              <input className="field" value={item} placeholder={t("itemPlaceholder")} onChange={(e) => setItem(e.target.value)} />
            </label>
            <div className="flex flex-col gap-1">
              <span className="flex items-center justify-between text-label font-medium text-muted">
                <label htmlFor="quick-amount">{t("amount")}</label>
                <select
                  aria-label={t("currency")}
                  className="bg-transparent font-mono !text-[12px] text-muted outline-none"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {CURRENCY_CODES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </span>
              <input
                id="quick-amount"
                className="field font-mono tabular-nums"
                inputMode="decimal"
                value={amount}
                placeholder="130"
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" role="radiogroup" aria-label={t("category")}>
            {cats.map((c) => (
              <button
                type="button"
                key={c.id}
                role="radio"
                aria-checked={category === c.id}
                className={`inline-flex shrink-0 items-center gap-1 rounded-sm border px-2 py-1 text-label whitespace-nowrap ${category === c.id ? "border-wine bg-lowest text-wine" : "border-transparent text-muted"}`}
                onClick={() => setCategory(c.id)}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                {c.name}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost px-3" aria-label={t("scanReceipt")} onClick={openDetails}>
              <Camera size={18} />
              <span className="text-label">{t("details")}</span>
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={!(Number(amount) > 0)}>
              <NotebookPen size={18} /> {t("addEntry")}
            </button>
          </div>
        </form>
      </section>

      {editing && (
        <ExpenseForm
          {...("id" in editing ? { initial: editing } : { draft: editing })}
          tripId={null}
          onClose={() => {
            if (!("id" in editing)) {
              setItem("");
              setAmount("");
            }
            setEditing(null);
          }}
        />
      )}
      {exporting && <ExportSheet onClose={() => setExporting(false)} />}
    </>
  );
}
