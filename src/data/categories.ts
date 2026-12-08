import { useLiveQuery } from "dexie-react-hooks";
import { useI18n, type TKey } from "../i18n";
import { db } from "./db";

// 顏色取自筆記本配色：酒紅、海霧藍、森林綠、牛皮、梅紫、墨褐
export const DEFAULT_CATEGORIES = [
  { id: "food", color: "#7A2E3A" },
  { id: "transport", color: "#2A5466" },
  { id: "lodging", color: "#2F5D3A" },
  { id: "shopping", color: "#B08850" },
  { id: "ticket", color: "#8C5A7A" },
  { id: "other", color: "#7A6558" },
] as const;

export const CUSTOM_COLORS = ["#5D1825", "#3E6B7E", "#6A8A4E", "#C4A47C", "#A05A3C", "#4A4E7A", "#9A6B6B", "#31312C"];

export const PAYMENTS = ["cash", "card", "epay", "ic", "other"] as const;

export const TAPES = ["cream", "wine", "teal", "kraft"] as const;

export interface CategoryView {
  id: string;
  name: string;
  color: string;
  custom: boolean;
}

/** 預設分類（依語言翻譯）＋自訂分類 */
export function useCategories(): CategoryView[] {
  const { t } = useI18n();
  const custom = useLiveQuery(() => db.categories.filter((c) => c.deleted === 0).toArray(), []) ?? [];
  return [
    ...DEFAULT_CATEGORIES.map((c) => ({ id: c.id, name: t(`cat_${c.id}` as TKey), color: c.color, custom: false })),
    ...custom.map((c) => ({ id: c.id, name: c.name, color: c.color, custom: true })),
  ];
}

/** 找不到（例如自訂分類被刪掉）就歸到「其他」 */
export function findCategory(list: CategoryView[], id: string): CategoryView {
  return list.find((c) => c.id === id) ?? list.find((c) => c.id === "other")!;
}

// Tailwind 只認得原始碼裡完整出現的 class 名稱，所以這裡逐一寫出來
const TAPE_CLASS: Record<string, string> = { cream: "tape-cream", wine: "tape-wine", teal: "tape-teal", kraft: "tape-kraft" };
export const tapeClass = (tape: string | undefined) => TAPE_CLASS[tape ?? ""] ?? "tape-cream";
