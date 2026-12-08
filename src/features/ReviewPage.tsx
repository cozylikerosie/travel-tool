import { useState } from "react";
import { useExpenses } from "../data/hooks";
import { useI18n } from "../i18n";
import { inRange, presetRange, slashDate, type DateRange, type RangeKey } from "../lib/dates";
import { SpendingBreakdown } from "./Spending";

const KEYS: RangeKey[] = ["thisMonth", "lastMonth", "thisWeek", "lastWeek", "custom"];

/** 記帳回顧頁（設計稿：本月記帳回顧） */
export function ReviewPage() {
  const { t } = useI18n();
  const all = useExpenses();
  const [key, setKey] = useState<RangeKey>("thisMonth");
  const [custom, setCustom] = useState<DateRange>(() => presetRange("thisMonth"));
  const [includeTrips, setIncludeTrips] = useState(false);

  const range = key === "custom" ? custom : presetRange(key);
  const rows = (all ?? []).filter((e) => (includeTrips || !e.tripId) && inRange(e.spentAt, range));
  const title =
    key === "thisMonth" || key === "lastMonth"
      ? range.from.slice(0, 7).replace("-", " / ")
      : `${slashDate(range.from).slice(5)} — ${slashDate(range.to).slice(5)}`;

  return (
    <>
      <section className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-label font-medium text-wine">{t("reviewTitle")}</span>
          <h1 className="font-serif text-2xl font-semibold">{title}</h1>
        </div>
        <div role="group" className="no-scrollbar inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-[8px] border border-line bg-card p-1">
          {KEYS.map((k) => (
            <button key={k} aria-pressed={key === k} className={key === k ? "chip-on" : "chip"} onClick={() => setKey(k)}>
              {t(k)}
            </button>
          ))}
        </div>
        {key === "custom" && (
          <div className="flex items-center gap-2">
            <input aria-label={t("from")} type="date" className="field-box" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
            <span className="text-muted">—</span>
            <input aria-label={t("to")} type="date" className="field-box" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
          </div>
        )}
        <label className="flex items-center gap-2 text-body-sm text-muted">
          <input type="checkbox" className="accent-wine" checked={includeTrips} onChange={(e) => setIncludeTrips(e.target.checked)} />
          {t("includeTrips")}
        </label>
      </section>
      <SpendingBreakdown expenses={rows} range={range} emptyText={t("noExpenses")} />
    </>
  );
}
