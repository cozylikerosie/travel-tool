import { Moon, Plane, Flower2, Star, ReceiptText, Compass } from "lucide-react";
import { useState, type ReactNode } from "react";
import { go } from "../app/router";
import { useI18n } from "../i18n";

// 筆記本封面：可換彈性繩顏色和吊飾（存在這台裝置），選「記帳」或「旅程」翻開
const CORDS = ["#1C1C18", "#5D1825", "#2A5466", "#003A1B"];
const CHARMS: Record<string, (size: number) => ReactNode> = {
  star: (s) => <Star size={s} fill="currentColor" />,
  moon: (s) => <Moon size={s} fill="currentColor" />,
  flower: (s) => <Flower2 size={s} />,
  plane: (s) => <Plane size={s} fill="currentColor" />,
};

const load = (k: string, d: string) => {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
};
const store = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
};

export function Cover() {
  const { t } = useI18n();
  const [cord, setCord] = useState(() => load("cord", CORDS[0]!));
  const [charm, setCharm] = useState(() => (CHARMS[load("charm", "star")] ? load("charm", "star") : "star"));
  const [flipping, setFlipping] = useState(false);

  const open = (path: string) => {
    setFlipping(true);
    setTimeout(() => go(path), 380);
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center p-4 [perspective:1400px]">
      <section
        aria-label={t("appName")}
        className={`flex min-h-[min(780px,calc(100dvh-2rem))] w-full origin-left overflow-hidden rounded-l-sm rounded-r-lg border border-line bg-card shadow-md transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d] ${flipping ? "pointer-events-none opacity-0 [transform:rotateY(-108deg)]" : ""}`}
      >
        <div className="notebook-spine w-4 shrink-0 border-r border-rule" aria-hidden="true" />
        <div className="relative flex flex-1 flex-col justify-between p-8">
          {/* 繩子顏色、吊飾 */}
          <div className="flex items-center justify-between gap-2 pt-4">
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t("cordColor")}>
              {CORDS.map((c) => (
                <button
                  key={c}
                  role="radio"
                  aria-checked={cord === c}
                  aria-label={c}
                  className={`h-5 w-5 rounded-full ${cord === c ? "ring-2 ring-wine ring-offset-2 ring-offset-card" : ""}`}
                  style={{ background: c }}
                  onClick={() => (setCord(c), store("cord", c))}
                />
              ))}
            </div>
            <div className="flex items-center gap-1" role="radiogroup" aria-label={t("charm")}>
              {Object.keys(CHARMS).map((k) => (
                <button
                  key={k}
                  role="radio"
                  aria-checked={charm === k}
                  aria-label={k}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border bg-paper ${charm === k ? "border-wine text-ink" : "border-line text-muted"}`}
                  onClick={() => (setCharm(k), store("charm", k))}
                >
                  {CHARMS[k]!(14)}
                </button>
              ))}
            </div>
          </div>

          {/* 橫向彈性繩＋吊飾 */}
          <div className="relative -mx-8 my-auto flex flex-col items-center">
            <div className="h-1 w-full shadow-sm transition-colors" style={{ background: cord }} />
            <div className="pointer-events-none -mt-0.5 flex flex-col items-center">
              <span className="h-2 w-2 rounded-full border border-outline bg-lowest" />
              <span className="drop-shadow-sm" style={{ color: cord }}>
                {CHARMS[charm]!(34)}
              </span>
            </div>
          </div>

          {/* 兩張手作紙標籤 */}
          <div className="grid grid-cols-2 gap-4 pb-6">
            <PaperTag rotate="-rotate-1" tape="-rotate-2" icon={<ReceiptText size={22} className="text-wine" />} onClick={() => open("/expenses")}>
              {t("coverLedger")}
            </PaperTag>
            <PaperTag rotate="rotate-1" tape="rotate-2" icon={<Compass size={22} className="text-teal" />} onClick={() => open("/trips")}>
              {t("coverTrips")}
            </PaperTag>
          </div>
        </div>
      </section>
    </div>
  );
}

function PaperTag(props: { rotate: string; tape: string; icon: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <button
      className={`relative w-full ${props.rotate} rounded-sm border border-line bg-lowest p-1 shadow-sm transition-transform duration-100 hover:rotate-0 active:scale-[0.98]`}
      onClick={props.onClick}
    >
      <span className={`washi tape-cream mx-auto -mt-3 mb-1 block !h-3 !w-11 ${props.tape}`} aria-hidden="true" />
      <span className="flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-line px-2 py-4">
        {props.icon}
        <span className="font-serif text-xl font-semibold">{props.children}</span>
      </span>
    </button>
  );
}
