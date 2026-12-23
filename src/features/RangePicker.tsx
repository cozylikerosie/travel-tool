import { useState } from "react";
import { useI18n } from "../i18n";
import { presetRange, type DateRange, type RangeKey } from "../lib/dates";

const KEYS: RangeKey[] = ["thisMonth", "lastMonth", "thisWeek", "lastWeek", "custom"];

/** 日期區間＋是否包含旅程花費（回顧頁和輸出表格共用） */
export function useRangePicker() {
  const [key, setKey] = useState<RangeKey>("thisMonth");
  const [custom, setCustom] = useState<DateRange>(() => presetRange("thisMonth"));
  const [includeTrips, setIncludeTrips] = useState(false);
  const range = key === "custom" ? custom : presetRange(key);
  return { key, setKey, custom, setCustom, includeTrips, setIncludeTrips, range };
}

export function RangePicker({ picker }: { picker: ReturnType<typeof useRangePicker> }) {
  const { t } = useI18n();
  const { key, setKey, custom, setCustom, includeTrips, setIncludeTrips } = picker;
  return (
    <>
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
    </>
  );
}
