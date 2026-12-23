import { useExpenses } from "../data/hooks";
import { useI18n } from "../i18n";
import { inRange, slashDate } from "../lib/dates";
import { RangePicker, useRangePicker } from "./RangePicker";
import { SpendingBreakdown } from "./Spending";

/** 記帳回顧頁（設計稿：本月記帳回顧） */
export function ReviewPage() {
  const { t } = useI18n();
  const all = useExpenses();
  const picker = useRangePicker();
  const { key, range, includeTrips } = picker;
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
        <RangePicker picker={picker} />
      </section>
      <SpendingBreakdown expenses={rows} range={range} emptyText={t("noExpenses")} />
    </>
  );
}
