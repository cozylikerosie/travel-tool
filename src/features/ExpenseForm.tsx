import { Camera, ImagePlus, Loader2, LocateFixed, MapPin, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../app/auth";
import { PAYMENTS, useCategories } from "../data/categories";
import type { Expense } from "../data/db";
import { usePhotoUrl } from "../data/hooks";
import { deleteExpense, newId, saveExpense, savePhoto } from "../data/repo";
import { useI18n, type TKey } from "../i18n";
import { nowLocal } from "../lib/dates";
import { getPosition, mapsUrl, reverseGeocode } from "../lib/geo";
import { compressImage } from "../lib/image";
import { findInvoiceInImage } from "../lib/invoice";
import { CURRENCY_CODES } from "../lib/money";
import { readReceiptWithAi } from "../lib/receiptAi";
import { Field, Sheet } from "./ui";

const remember = (k: string, v?: string) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
  return null;
};

/** 從快速記帳帶過來的草稿 */
export interface ExpenseDraft {
  note: string;
  amount: string;
  currency: string;
  category: string;
  spentAt: string;
}

interface Props {
  initial?: Expense;
  draft?: ExpenseDraft;
  tripId: string | null;
  defaultCurrency?: string;
  onClose: () => void;
}

export function ExpenseForm({ initial, draft, tripId, defaultCurrency, onClose }: Props) {
  const { t, lang } = useI18n();
  const { session } = useAuth();
  const cats = useCategories();
  const isTrip = !!(initial?.tripId ?? tripId);

  const [amount, setAmount] = useState(initial ? String(initial.amount) : (draft?.amount ?? ""));
  const [currency, setCurrency] = useState(initial?.currency ?? draft?.currency ?? defaultCurrency ?? remember("lastCurrency") ?? "TWD");
  const [category, setCategory] = useState(initial?.category ?? draft?.category ?? "food");
  const [payment, setPayment] = useState(initial?.payment ?? remember("lastPayment") ?? "cash");
  const [spentAt, setSpentAt] = useState(initial?.spentAt ?? draft?.spentAt ?? nowLocal());
  const [note, setNote] = useState(initial?.note ?? draft?.note ?? "");
  const [place, setPlace] = useState(initial?.place ?? "");
  const [coords, setCoords] = useState(initial?.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null);
  const [photoId, setPhotoId] = useState(initial?.photoId ?? null);
  const [newPhoto, setNewPhoto] = useState<Blob | null>(null);
  const [newPhotoUrl, setNewPhotoUrl] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const savedPhotoUrl = usePhotoUrl(photoId);

  async function locate() {
    setLocating(true);
    const p = await getPosition();
    setLocating(false);
    if (!p) return;
    setCoords(p);
    const name = await reverseGeocode(p, lang);
    if (name) setPlace(name);
  }

  // 旅程中新增花費：自動抓 GPS
  useEffect(() => {
    if (isTrip && !initial) void locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => void (newPhotoUrl && URL.revokeObjectURL(newPhotoUrl)), [newPhotoUrl]);

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setMessage("");
    setReading(true);
    try {
      const small = await compressImage(file);
      setNewPhoto(small);
      setNewPhotoUrl(URL.createObjectURL(small));

      // 先找台灣電子發票 QR code（用原圖，解析度較高）
      const invoice = await findInvoiceInImage(file).catch(() => null);
      if (invoice) {
        setAmount(String(invoice.amount));
        setCurrency("TWD");
        setSpentAt(`${invoice.date}T${spentAt.slice(11, 16)}`);
        setMessage(t("qrFound", { n: invoice.number }));
        return;
      }
      // 其他收據交給 AI（需要登入）
      if (!session) {
        setMessage(t("aiNeedLogin"));
        return;
      }
      const g = await readReceiptWithAi(small);
      if (g.amount != null) setAmount(String(g.amount));
      if (g.currency && CURRENCY_CODES.includes(g.currency)) setCurrency(g.currency);
      if (g.date) setSpentAt(`${g.date}T${g.time ?? spentAt.slice(11, 16)}`);
      if (g.merchant && !note) setNote(g.merchant);
      if (g.category && cats.some((c) => c.id === g.category)) setCategory(g.category);
      setMessage(g.amount != null ? t("aiFilled") : t("aiFailed"));
    } catch {
      setMessage(t("aiFailed"));
    } finally {
      setReading(false);
    }
  }

  async function submit() {
    const value = Number(amount.replace(/,/g, ""));
    if (!(value > 0)) {
      setError(t("amountRequired"));
      return;
    }
    const finalPhotoId = newPhoto ? await savePhoto(newPhoto) : photoId;
    await saveExpense({
      id: initial?.id ?? newId(),
      tripId: initial?.tripId ?? tripId,
      amount: value,
      currency,
      category,
      payment,
      spentAt,
      note: note.trim(),
      place: place.trim(),
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      photoId: finalPhotoId,
    });
    remember("lastCurrency", currency);
    remember("lastPayment", payment);
    onClose();
  }

  const previewUrl = newPhotoUrl ?? savedPhotoUrl;

  return (
    <Sheet title={initial ? t("editExpense") : t("newExpense")} onClose={onClose}>
      <div className="space-y-4">
        {/* 拍發票 */}
        <div className="flex gap-2">
          <label className="btn-ghost flex-1 cursor-pointer">
            <Camera size={18} /> {t("scanReceipt")}
            <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onPhoto(e.target.files?.[0])} />
          </label>
          <label className="btn-ghost cursor-pointer" aria-label={t("pickFromAlbum")}>
            <ImagePlus size={18} />
            <input type="file" accept="image/*" hidden onChange={(e) => void onPhoto(e.target.files?.[0])} />
          </label>
        </div>
        {(reading || message) && (
          <p className="flex items-center gap-2 rounded-sm border border-line bg-lowest px-3 py-2 text-body-sm">
            {reading && <Loader2 size={16} className="animate-spin" />}
            {reading ? t("reading") : message}
          </p>
        )}
        {previewUrl && (
          <div className="relative">
            <img src={previewUrl} alt={t("receipt")} className="mx-auto block h-auto max-h-72 w-auto max-w-full rounded-sm border border-line" />
            <button
              className="absolute top-2 right-2 rounded-full bg-black/55 p-1.5 text-white"
              aria-label={t("removePhoto")}
              onClick={() => {
                setNewPhoto(null);
                setNewPhotoUrl(null);
                setPhotoId(null);
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}

        {/* 金額＋幣別 */}
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
          <Field label={t("amount")}>
            <input
              className="field font-mono text-2xl font-medium tabular-nums"
              inputMode="decimal"
              autoFocus={!initial}
              value={amount}
              placeholder="0"
              onChange={(e) => {
                setAmount(e.target.value);
                setError("");
              }}
            />
          </Field>
          </div>
          <div className="w-28 shrink-0">
            <Field label={t("currency")}>
              <select className="field-box mt-2" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {CURRENCY_CODES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        {error && <p className="-mt-2 text-sm text-danger">{error}</p>}

        <div>
          <span className="label">{t("category")}</span>
          <div className="grid grid-cols-3 gap-2">
            {cats.map((c) => (
              <button
                key={c.id}
                className={`inline-flex items-center justify-center gap-1.5 rounded-sm border px-2 py-2 text-body-sm ${category === c.id ? "border-wine bg-lowest font-medium text-wine" : "border-line bg-card"}`}
                onClick={() => setCategory(c.id)}
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c.color }} />
                <span className="truncate">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">{t("payment")}</span>
          <div className="flex flex-wrap gap-2">
            {PAYMENTS.map((p) => (
              <button key={p} className={payment === p ? "chip-on" : "chip"} onClick={() => setPayment(p)}>
                {t(`pay_${p}` as TKey)}
              </button>
            ))}
          </div>
        </div>

        <Field label={t("dateTime")}>
          <input className="field-box" type="datetime-local" value={spentAt} onChange={(e) => setSpentAt(e.target.value)} />
        </Field>

        <Field label={t("note")}>
          <input className="field" value={note} placeholder={t("notePlaceholder")} onChange={(e) => setNote(e.target.value)} />
        </Field>

        {isTrip && (
          <div>
            <span className="label">{t("place")}</span>
            <div className="flex gap-2">
              <input className="field" value={place} placeholder={locating ? t("locating") : t("placePlaceholder")} onChange={(e) => setPlace(e.target.value)} />
              <button className="btn-ghost px-3" aria-label={t("relocate")} onClick={() => void locate()} disabled={locating}>
                {locating ? <Loader2 size={18} className="animate-spin" /> : <LocateFixed size={18} />}
              </button>
            </div>
            {coords && (
              <a className="mt-1 inline-flex items-center gap-1 text-body-sm text-teal" href={mapsUrl(coords)} target="_blank" rel="noreferrer">
                <MapPin size={14} /> {t("openMap")}
              </a>
            )}
          </div>
        )}

        <div className="flex gap-2 pt-2">
          {initial && (
            <button
              className="btn-ghost text-danger"
              aria-label={t("delete")}
              onClick={async () => {
                if (confirm(t("confirmDelete"))) {
                  await deleteExpense(initial.id);
                  onClose();
                }
              }}
            >
              <Trash2 size={18} />
            </button>
          )}
          <button className="btn-primary flex-1" onClick={() => void submit()} disabled={reading}>
            {t("save")}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
