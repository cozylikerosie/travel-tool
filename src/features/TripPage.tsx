import { ImagePlus, Loader2, LocateFixed, NotebookPen, ReceiptText, Settings2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { go } from "../app/router";
import { TAPES, tapeClass } from "../data/categories";
import type { Expense, Memory } from "../data/db";
import { useExpenses, useMemories, usePhotoUrl, useTrip } from "../data/hooks";
import { deleteMemory, newId, saveMemory, savePhoto } from "../data/repo";
import { useI18n, type TKey } from "../i18n";
import { dayNumber, nowLocal, slashDay, slashRange } from "../lib/dates";
import { getPosition, reverseGeocode } from "../lib/geo";
import { compressImage } from "../lib/image";
import { ExpenseForm } from "./ExpenseForm";
import { ExpenseLine, SpendingBreakdown } from "./Spending";
import { TripForm } from "./TripsPage";
import { Empty, Sheet } from "./ui";

type Editing = { kind: "expense"; row?: Expense } | { kind: "memory"; row: Memory } | { kind: "trip" } | null;

/** 旅程紀錄頁（設計稿 P.18）：隨筆時間軸＋花費 */
export function TripPage({ id }: { id: string }) {
  const { t } = useI18n();
  const trip = useTrip(id);
  const expenses = useExpenses(id) ?? [];
  const memories = useMemories(id) ?? [];
  const [tab, setTab] = useState<"journal" | "spending">("journal");
  const [editing, setEditing] = useState<Editing>(null);
  const missing = trip === null || trip?.deleted === 1;
  useEffect(() => {
    if (missing) go("/trips");
  }, [missing]);

  if (!trip || missing) return null;

  return (
    <>
      <section className="flex flex-col gap-1 border-b border-line pb-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-label text-teal tabular-nums">{slashRange(trip.startDate, trip.endDate)}</span>
          <button className="-mr-1 inline-flex items-center gap-1 p-1 text-label font-medium text-muted" aria-label={t("editTrip")} onClick={() => setEditing({ kind: "trip" })}>
            {trip.currency} <Settings2 size={15} />
          </button>
        </div>
        <h1 className="font-serif text-2xl font-semibold text-balance">{trip.name}</h1>
      </section>

      <div role="group" className="inline-flex w-fit gap-1 rounded-[8px] border border-line bg-card p-1">
        {(["journal", "spending"] as const).map((k) => (
          <button key={k} aria-pressed={tab === k} className={tab === k ? "chip-on !text-teal" : "chip"} onClick={() => setTab(k)}>
            {t(k)}
          </button>
        ))}
      </div>

      {tab === "journal" ? (
        <>
          <Journal
            tripStart={trip.startDate}
            expenses={expenses}
            memories={memories}
            onExpense={(row) => setEditing({ kind: "expense", row })}
            onMemory={(row) => setEditing({ kind: "memory", row })}
          />
          <section className="mt-auto flex flex-col gap-2 pt-4">
            <MemoryComposer tripId={trip.id} />
            <button className="btn-ghost w-full" onClick={() => setEditing({ kind: "expense" })}>
              <ReceiptText size={18} className="text-wine" /> {t("addExpense")}
            </button>
          </section>
        </>
      ) : (
        <>
          <SpendingBreakdown expenses={expenses} range={{ from: trip.startDate, to: trip.endDate }} emptyText={t("noExpenses")} />
          <ul className="flex flex-col">
            {expenses.map((e) => (
              <ExpenseLine key={e.id} e={e} showDate onClick={() => setEditing({ kind: "expense", row: e })} />
            ))}
          </ul>
          <button className="btn-primary mt-auto w-full" onClick={() => setEditing({ kind: "expense" })}>
            <ReceiptText size={18} /> {t("addExpense")}
          </button>
        </>
      )}

      {editing?.kind === "expense" && (
        <ExpenseForm initial={editing.row} tripId={trip.id} defaultCurrency={trip.currency} onClose={() => setEditing(null)} />
      )}
      {editing?.kind === "memory" && (
        <Sheet title={t("editMemory")} onClose={() => setEditing(null)}>
          <MemoryComposer tripId={trip.id} initial={editing.row} onDone={() => setEditing(null)} />
        </Sheet>
      )}
      {editing?.kind === "trip" && <TripForm initial={trip} onClose={() => setEditing(null)} />}
    </>
  );
}

// ── 隨筆時間軸 ─────────────────────────────────────

type Item = { kind: "expense"; at: string; row: Expense } | { kind: "memory"; at: string; row: Memory };

function Journal(props: {
  tripStart: string;
  expenses: Expense[];
  memories: Memory[];
  onExpense: (e: Expense) => void;
  onMemory: (m: Memory) => void;
}) {
  const { t, locale } = useI18n();
  const items: Item[] = [
    ...props.memories.map((row) => ({ kind: "memory" as const, at: row.happenedAt, row })),
    ...props.expenses.map((row) => ({ kind: "expense" as const, at: row.spentAt, row })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  if (!items.length) return <Empty>{t("emptyTimeline")}</Empty>;

  const days = new Map<string, Item[]>();
  for (const it of items) days.set(it.at.slice(0, 10), [...(days.get(it.at.slice(0, 10)) ?? []), it]);

  return (
    <div className="flex flex-col gap-6">
      {[...days.entries()].map(([day, list]) => {
        const n = dayNumber(props.tripStart, day);
        return (
          <section key={day} className="flex flex-col gap-2">
            <h2 className="flex items-baseline gap-2 border-b border-line pb-1">
              {n >= 1 && <span className="font-serif text-lg font-semibold">{t("dayN", { n })}</span>}
              <span className="font-mono text-label text-muted tabular-nums">{slashDay(day, locale)}</span>
            </h2>
            <ul className="flex flex-col gap-4">
              {list.map((it) =>
                it.kind === "memory" ? (
                  <MemoryEntry key={it.row.id} m={it.row} onClick={() => props.onMemory(it.row)} />
                ) : (
                  <ExpenseLine key={it.row.id} e={it.row} onClick={() => props.onExpense(it.row)} />
                ),
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** 用紙膠帶貼上的照片：照原比例完整顯示，不裁切；太長的直式照片限制高度 */
function TapedPhoto({ src, tape, maxH = "max-h-[70vh]" }: { src: string | null; tape: string; maxH?: string }) {
  return (
    <figure className="relative py-2">
      <div className={`washi ${tapeClass(tape)} relative z-10 mx-auto -mb-2 -rotate-1`} aria-hidden="true" />
      {src ? (
        <img src={src} alt="" className={`mx-auto block h-auto w-auto max-w-full rounded-sm border border-line shadow-sm ${maxH}`} />
      ) : (
        <div className="aspect-[4/3] w-full animate-pulse rounded-sm border border-line bg-card" />
      )}
      <div className={`washi ${tapeClass(tape)} relative z-10 mx-auto -mt-2 rotate-1`} aria-hidden="true" />
    </figure>
  );
}

function MemoryEntry({ m, onClick }: { m: Memory; onClick: () => void }) {
  const url = usePhotoUrl(m.photoId);
  return (
    <li>
      <button className="flex w-full flex-col gap-2 border-b border-rule pb-4 text-left" onClick={onClick}>
        <span className="font-mono text-label text-teal tabular-nums">
          {m.happenedAt.slice(11, 16)}
          {m.place && ` · ${m.place}`}
        </span>
        {m.photoId && <TapedPhoto src={url} tape={m.tape} />}
        {m.text && <p className="text-body text-pretty whitespace-pre-wrap">{m.text}</p>}
      </button>
    </li>
  );
}

// ── 寫隨筆：地點、隨筆、照片、紙膠帶 ─────────────────────────

function MemoryComposer({ tripId, initial, onDone }: { tripId: string; initial?: Memory; onDone?: () => void }) {
  const { t, lang } = useI18n();
  const [place, setPlace] = useState(initial?.place ?? "");
  const [text, setText] = useState(initial?.text ?? "");
  const [tape, setTape] = useState(initial?.tape ?? "cream");
  const [happenedAt, setAt] = useState(initial?.happenedAt ?? "");
  const [coords, setCoords] = useState(initial?.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null);
  const [photoId, setPhotoId] = useState(initial?.photoId ?? null);
  const [newPhoto, setNewPhoto] = useState<Blob | null>(null);
  const [newUrl, setNewUrl] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const savedUrl = usePhotoUrl(photoId);
  const preview = newUrl ?? savedUrl;

  async function locate() {
    setLocating(true);
    const p = await getPosition();
    setLocating(false);
    if (!p) return;
    setCoords(p);
    const name = await reverseGeocode(p, lang);
    if (name) setPlace((cur) => cur || name);
  }
  // 新隨筆：自動抓 GPS
  useEffect(() => {
    if (!initial) void locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => void (newUrl && URL.revokeObjectURL(newUrl)), [newUrl]);

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    const small = await compressImage(file);
    setNewPhoto(small);
    setNewUrl(URL.createObjectURL(small));
  }

  const canSave = !!(preview || text.trim());

  async function submit() {
    if (!canSave) return;
    setSaving(true);
    const finalPhotoId = newPhoto ? await savePhoto(newPhoto) : photoId;
    await saveMemory({
      id: initial?.id ?? newId(),
      tripId,
      photoId: finalPhotoId,
      text: text.trim(),
      tape,
      happenedAt: happenedAt || nowLocal(),
      place: place.trim(),
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    });
    setSaving(false);
    if (onDone) return onDone();
    // 清空，準備寫下一則
    setText("");
    setPhotoId(null);
    setNewPhoto(null);
    setNewUrl(null);
  }

  return (
    <form
      className={initial ? "flex flex-col gap-3" : "card flex flex-col gap-3 p-4"}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="flex flex-col gap-1">
        <span className="text-label font-medium text-muted">{t("place")}</span>
        <span className="flex items-center gap-1">
          <input className="field focus:border-teal" value={place} placeholder={locating ? t("locating") : t("placePlaceholder")} onChange={(e) => setPlace(e.target.value)} />
          <button type="button" className="p-1 text-teal" aria-label={t("relocate")} onClick={() => void locate()} disabled={locating}>
            {locating ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />}
          </button>
        </span>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-label font-medium text-muted">{t("journalNote")}</span>
        <textarea
          rows={initial ? 4 : 2}
          className="field resize-none focus:border-teal"
          value={text}
          placeholder={t("journalNotePlaceholder")}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {initial && (
        <label className="flex flex-col gap-1">
          <span className="text-label font-medium text-muted">{t("dateTime")}</span>
          <input className="field-box" type="datetime-local" value={happenedAt} onChange={(e) => setAt(e.target.value)} />
        </label>
      )}

      <div className="flex flex-col gap-2 border-t border-rule pt-2">
        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-line bg-paper px-2 py-1 text-label font-medium hover:bg-card">
            <ImagePlus size={16} className="text-teal" />
            {preview ? t("photoChosen") : t("attachPhoto")}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onPhoto(e.target.files?.[0])} />
          </label>
          {preview ? (
            <button
              type="button"
              className="inline-flex items-center gap-1 text-label text-muted"
              onClick={() => (setNewPhoto(null), setNewUrl(null), setPhotoId(null))}
            >
              <Trash2 size={14} /> {t("removePhoto")}
            </button>
          ) : (
            <span className="text-body-sm text-muted">{t("pickTape")}</span>
          )}
        </div>
        <div role="radiogroup" aria-label={t("pickTape")} className="grid grid-cols-4 gap-2">
          {TAPES.map((k) => (
            <button
              type="button"
              key={k}
              role="radio"
              aria-checked={tape === k}
              className={`flex flex-col items-center gap-1 rounded-sm border p-1 ${tape === k ? "border-wine bg-paper" : "border-line bg-lowest"}`}
              onClick={() => setTape(k)}
            >
              <span className={`washi ${tapeClass(k)} !h-3.5 !w-full`} aria-hidden="true" />
              <span className={`text-label font-medium ${tape === k ? "text-ink" : "text-muted"}`}>{t(`tape_${k}` as TKey)}</span>
            </button>
          ))}
        </div>
        {preview && <TapedPhoto src={preview} tape={tape} maxH="max-h-64" />}
      </div>

      <div className="flex gap-2">
        {initial && (
          <button
            type="button"
            className="btn-ghost text-danger"
            aria-label={t("delete")}
            onClick={async () => {
              if (confirm(t("confirmDelete"))) {
                await deleteMemory(initial.id);
                onDone?.();
              }
            }}
          >
            <Trash2 size={18} />
          </button>
        )}
        <button type="submit" className="btn-primary flex-1" disabled={!canSave || saving}>
          <NotebookPen size={18} /> {initial ? t("save") : t("writeEntry")}
        </button>
      </div>
    </form>
  );
}
