import { ArrowRight, LogIn, NotebookPen } from "lucide-react";
import { useState } from "react";
import { useAuth, useCanUseTrips } from "../app/auth";
import { go } from "../app/router";
import { tapeClass } from "../data/categories";
import type { Memory, Trip } from "../data/db";
import { useAllMemories, usePhotoUrl, useTrips } from "../data/hooks";
import { deleteTrip, newId, saveTrip } from "../data/repo";
import { useI18n } from "../i18n";
import { slashRange, toDateStr } from "../lib/dates";
import { CURRENCY_CODES } from "../lib/money";
import { Field, Sheet } from "./ui";

/** 旅程目錄（設計稿 _3） */
export function TripsPage() {
  const { t } = useI18n();
  const { configured, signIn } = useAuth();
  const canUse = useCanUseTrips();
  const trips = useTrips();
  const memories = useAllMemories() ?? [];

  if (!canUse) {
    return (
      <>
        <h1 className="border-b border-line pb-2 font-serif text-2xl font-semibold">{t("tripIndex")}</h1>
        <div className="card flex flex-col items-center gap-4 p-6 text-center">
          <p className="text-body leading-relaxed">{t("loginForTrips")}</p>
          {configured ? (
            <button className="btn-teal" onClick={() => void signIn()}>
              <LogIn size={18} /> {t("loginGoogle")}
            </button>
          ) : (
            <p className="text-body-sm text-muted">{t("notConfigured")}</p>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <section className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
        <h1 className="font-serif text-2xl font-semibold">{t("tripIndex")}</h1>
        <span className="font-mono text-label text-teal tabular-nums">{t("tripCount", { n: trips?.length ?? 0 })}</span>
      </section>
      <ul className="flex flex-col gap-4">
        {trips?.map((trip) => (
          <TripCard key={trip.id} trip={trip} memories={memories.filter((m) => m.tripId === trip.id)} />
        ))}
      </ul>
      <NewTripForm />
    </>
  );
}

function TripCard({ trip, memories }: { trip: Trip; memories: Memory[] }) {
  const { t } = useI18n();
  const withPhoto = memories.filter((m) => m.photoId).sort((a, b) => a.happenedAt.localeCompare(b.happenedAt));
  const cover = usePhotoUrl(withPhoto[0]?.photoId);
  return (
    <li>
      <button
        className="card flex w-full items-center gap-4 p-4 text-left transition-transform duration-100 hover:bg-card-hi active:scale-[0.99]"
        onClick={() => go(`/trips/${trip.id}`)}
      >
        {cover && (
          <span className="relative shrink-0 pt-1">
            <span className={`washi ${tapeClass(withPhoto[0]!.tape)} relative z-10 mx-auto -mb-1.5 block !h-2.5 !w-9 -rotate-2`} aria-hidden="true" />
            <img src={cover} alt="" className="h-16 w-16 rounded-sm border border-line object-cover" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-mono text-label text-teal tabular-nums">{slashRange(trip.startDate, trip.endDate)}</span>
          <span className="font-serif text-xl font-semibold text-balance">{trip.name}</span>
          <span className="text-body-sm text-muted">
            {memories.length ? t("tripMeta", { p: withPhoto.length, m: memories.length }) : t("noMemoriesYet")}
          </span>
        </span>
        <ArrowRight size={20} className="shrink-0 text-teal" />
      </button>
    </li>
  );
}

/** 頁尾的「開啟新旅程」表單 */
function NewTripForm() {
  const { t } = useI18n();
  const today = toDateStr(new Date());
  const [name, setName] = useState("");
  const [startDate, setStart] = useState(today);
  const [endDate, setEnd] = useState(today);
  const [currency, setCurrency] = useState("JPY");

  async function submit() {
    if (!name.trim()) return;
    const id = newId();
    await saveTrip({ id, name: name.trim(), startDate, endDate: endDate < startDate ? startDate : endDate, currency });
    go(`/trips/${id}`);
  }

  return (
    <section className="mt-auto pt-4">
      <form
        className="card flex flex-col gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-label font-medium text-muted">{t("tripName")}</span>
            <input className="field focus:border-teal" value={name} placeholder={t("tripNamePlaceholder")} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-label font-medium text-muted">{t("currency")}</span>
            <select className="field-box px-1 font-mono" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCY_CODES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-label font-medium text-muted">{t("startDate")}</span>
            <input className="field-box px-1 font-mono" type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-label font-medium text-muted">{t("endDate")}</span>
            <input className="field-box px-1 font-mono" type="date" value={endDate} min={startDate} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <button type="submit" className="btn-primary" disabled={!name.trim()}>
          <NotebookPen size={18} /> {t("addThisTrip")}
        </button>
      </form>
    </section>
  );
}

/** 編輯旅程（旅程紀錄頁右上角） */
export function TripForm({ initial, onClose }: { initial: Trip; onClose: () => void }) {
  const { t } = useI18n();
  const [name, setName] = useState(initial.name);
  const [startDate, setStart] = useState(initial.startDate);
  const [endDate, setEnd] = useState(initial.endDate);
  const [currency, setCurrency] = useState(initial.currency);

  async function submit() {
    if (!name.trim()) return;
    await saveTrip({ id: initial.id, name: name.trim(), startDate, endDate: endDate < startDate ? startDate : endDate, currency });
    onClose();
  }

  return (
    <Sheet title={t("editTrip")} onClose={onClose}>
      <div className="space-y-4">
        <Field label={t("tripName")}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("startDate")}>
            <input className="field-box" type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label={t("endDate")}>
            <input className="field-box" type="date" value={endDate} min={startDate} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        <Field label={t("defaultCurrency")}>
          <select className="field-box" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCY_CODES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <div className="flex gap-2 pt-2">
          <button
            className="btn-ghost text-danger"
            onClick={async () => {
              if (confirm(t("confirmDeleteTrip"))) {
                await deleteTrip(initial.id);
                onClose();
                go("/trips");
              }
            }}
          >
            {t("deleteTrip")}
          </button>
          <button className="btn-primary flex-1" disabled={!name.trim()} onClick={() => void submit()}>
            {t("save")}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
