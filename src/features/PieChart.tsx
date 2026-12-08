export interface Slice {
  key: string;
  value: number;
  color: string;
}

/** 實心圓餅圖（設計稿：本月記帳回顧） */
export function PieChart({ slices, label }: { slices: Slice[]; label: string }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = 25;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={label}>
      {total === 0 && <circle cx="50" cy="50" r={r} fill="transparent" stroke="var(--color-rule)" strokeWidth="50" />}
      {slices.map((s) => {
        const len = (s.value / total) * c;
        const el = (
          <circle
            key={s.key}
            cx="50"
            cy="50"
            r={r}
            fill="transparent"
            stroke={s.color}
            strokeWidth="50"
            strokeDasharray={`${len} ${c}`}
            strokeDashoffset={-offset}
          />
        );
        offset += len;
        return el;
      })}
    </svg>
  );
}
