import { Download } from "lucide-react";
import { findCategory, PAYMENTS, useCategories } from "../data/categories";
import { useExpenses, useTrips } from "../data/hooks";
import { useI18n, type TKey } from "../i18n";
import { saveCsv, toCsv } from "../lib/csv";
import { inRange } from "../lib/dates";
import { formatMoney, totalsByCurrency } from "../lib/money";
import { RangePicker, useRangePicker } from "./RangePicker";
import { Empty, Sheet } from "./ui";

/** 把花費輸出成表格：先在畫面上看，也可以下載成 CSV（Excel、Google 試算表都能開） */
export function ExportSheet({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n();
  const cats = useCategories();
  const trips = useTrips() ?? [];
  const picker = useRangePicker();
  const { range, includeTrips } = picker;
  const rows = (useExpenses() ?? [])
    .filter((e) => (includeTrips || !e.tripId) && inRange(e.spentAt, range))
    .sort((a, b) => a.spentAt.localeCompare(b.spentAt));

  const catName = (id: string) => findCategory(cats, id).name;
  const payName = (id: string) => ((PAYMENTS as readonly string[]).includes(id) ? t(`pay_${id}` as TKey) : id);

  function download() {
    const head = [t("date"), t("time"), t("itemLabel"), t("category"), t("payment"), t("currency"), t("amount"), t("place")];
    const body = rows.map((e) => [
      e.spentAt.slice(0, 10),
      e.spentAt.slice(11, 16),
      e.note,
      catName(e.category),
      payName(e.payment),
      e.currency,
      e.amount,
      e.place,
      ...(includeTrips ? [trips.find((x) => x.id === e.tripId)?.name ?? ""] : []),
    ]);
    void saveCsv(`${t("appName")}_${range.from}_${range.to}.csv`, toCsv([includeTrips ? [...head, t("navTrips")] : head, ...body]));
  }

  return (
    <Sheet title={t("exportTable")} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <RangePicker picker={picker} />
        {rows.length === 0 ? (
          <Empty>{t("noExpenses")}</Empty>
        ) : (
          <>
            <div className="max-h-[55dvh] overflow-auto rounded-sm border border-line bg-paper">
              <table className="w-full text-left text-body-sm">
                <thead className="sticky top-0 bg-card text-label text-muted">
                  <tr>
                    {[t("date"), t("itemLabel"), t("amount"), t("category"), t("payment")].map((h) => (
                      <th key={h} scope="col" className={`px-2 py-2 font-medium whitespace-nowrap ${h === t("amount") ? "text-right" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e.id} className="border-t border-rule align-top">
                      <td className="px-2 py-2 font-mono text-label whitespace-nowrap text-muted tabular-nums">
                        {e.spentAt.slice(5, 10).replace("-", "/")}
                        <br />
                        {e.spentAt.slice(11, 16)}
                      </td>
                      <td className="min-w-28 px-2 py-2">{e.note || "—"}</td>
                      <td className="px-2 py-2 text-right font-mono whitespace-nowrap text-wine tabular-nums">{formatMoney(e.amount, e.currency, locale)}</td>
                      <td className="px-2 py-2 whitespace-nowrap">{catName(e.category)}</td>
                      <td className="px-2 py-2 whitespace-nowrap">{payName(e.payment)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-baseline justify-between gap-2 text-body-sm">
              <span className="text-muted">
                {t("total")} · {t("entries", { n: rows.length })}
              </span>
              <span className="mono-money text-right whitespace-pre-line text-wine">
                {totalsByCurrency(rows)
                  .map(([c, v]) => formatMoney(v, c, locale))
                  .join("\n")}
              </span>
            </div>
            <button className="btn-primary w-full" onClick={download}>
              <Download size={18} /> {t("downloadCsv")}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}
