import { BookOpen, Compass, ReceiptText, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { Cover } from "../features/Cover";
import { LedgerPage } from "../features/LedgerPage";
import { ReviewPage } from "../features/ReviewPage";
import { SettingsPage } from "../features/SettingsPage";
import { TripPage } from "../features/TripPage";
import { TripsPage } from "../features/TripsPage";
import { useI18n } from "../i18n";
import { AuthProvider } from "./auth";
import { go, useRoute, type Route } from "./router";

export function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}

function Shell() {
  const route = useRoute();
  if (route.name === "cover") return <Cover />;
  return (
    <Notebook route={route}>
      {route.name === "ledger" && <LedgerPage />}
      {route.name === "review" && <ReviewPage />}
      {route.name === "trips" && <TripsPage />}
      {route.name === "trip" && <TripPage id={route.id} />}
      {route.name === "settings" && <SettingsPage />}
    </Notebook>
  );
}

/** 翻開的筆記本：左側裝訂、頁首索引標籤、橫線紙內頁 */
function Notebook({ route, children }: { route: Route; children: ReactNode }) {
  const { t } = useI18n();
  const chapter = route.name === "trips" || route.name === "trip" ? "trips" : route.name === "settings" ? null : "ledger";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-1 overflow-hidden rounded-l-sm rounded-r-lg border border-line bg-paper shadow-sm">
        <div className="notebook-spine w-3.5 shrink-0 border-r border-rule" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-col gap-2 border-b border-line bg-card px-5 pt-4">
            <div className="flex items-center justify-between gap-2">
              <button className="inline-flex items-center gap-1 rounded-[8px] border border-line bg-card px-2 py-1 text-label font-medium active:scale-[0.98]" onClick={() => go("/")}>
                <BookOpen size={16} /> {t("closeBook")}
              </button>
              <button
                className={`rounded-full p-1.5 ${route.name === "settings" ? "text-wine" : "text-muted"}`}
                aria-label={t("settings")}
                onClick={() => go("/settings")}
              >
                <Settings size={18} />
              </button>
            </div>
            <nav role="tablist" className="flex items-center gap-2">
              <Tab active={chapter === "ledger"} color="wine" icon={<ReceiptText size={18} />} onClick={() => go("/expenses")}>
                {t("chapterLedger")}
              </Tab>
              <Tab active={chapter === "trips"} color="teal" icon={<Compass size={18} />} onClick={() => go("/trips")}>
                {t("chapterTrips")}
              </Tab>
            </nav>
          </header>
          <main className="notebook-ruled flex flex-1 flex-col gap-4 p-5">{children}</main>
        </div>
      </div>
    </div>
  );
}

function Tab(props: { active: boolean; color: "wine" | "teal"; icon: ReactNode; onClick: () => void; children: ReactNode }) {
  const on = props.color === "wine" ? "border-wine text-wine" : "border-teal text-teal";
  return (
    <button
      role="tab"
      aria-selected={props.active}
      className={`inline-flex items-center gap-1 border-b-2 px-3 py-2 text-sm font-medium ${props.active ? on : "border-transparent text-muted"}`}
      onClick={props.onClick}
    >
      {props.icon}
      {props.children}
    </button>
  );
}
