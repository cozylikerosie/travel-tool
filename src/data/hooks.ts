import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { db } from "./db";
import { loadPhoto } from "./sync";

export const useTrips = () =>
  useLiveQuery(async () => (await db.trips.filter((t) => t.deleted === 0).toArray()).sort((a, b) => b.startDate.localeCompare(a.startDate)), []);

/** undefined = 讀取中；null = 找不到 */
export const useTrip = (id: string) => useLiveQuery(async () => (await db.trips.get(id)) ?? null, [id]);

export const useExpenses = (tripId?: string) =>
  useLiveQuery(async () => {
    const rows = tripId ? await db.expenses.where("tripId").equals(tripId).toArray() : await db.expenses.toArray();
    return rows.filter((e) => e.deleted === 0).sort((a, b) => b.spentAt.localeCompare(a.spentAt));
  }, [tripId]);

export const useMemories = (tripId: string) =>
  useLiveQuery(async () => (await db.memories.where("tripId").equals(tripId).toArray()).filter((m) => m.deleted === 0), [tripId]);

/** 照片 id → 可顯示的網址（本機沒有就從雲端下載） */
export function usePhotoUrl(photoId: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photoId) {
      setUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let alive = true;
    void loadPhoto(photoId).then((blob) => {
      if (!alive || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);
  return url;
}

/** 所有旅程的回憶（旅程目錄要顯示縮圖和篇數） */
export const useAllMemories = () => useLiveQuery(async () => (await db.memories.toArray()).filter((m) => m.deleted === 0), []);
