import Dexie, { type Table } from "dexie";

// 所有資料先存在本機（IndexedDB），登入後再同步到 Supabase。
// dirty = 1 代表本機有改動還沒上傳；deleted = 1 是軟刪除（同步時才知道要刪）。
// Dexie 不能索引布林值，所以用 0 / 1。

type Flag = 0 | 1;

interface SyncFields {
  updatedAt: string; // ISO 時間，衝突時以較新的為準
  deleted: Flag;
  dirty: Flag;
}

export interface Expense extends SyncFields {
  id: string;
  tripId: string | null; // null = 日常記帳
  amount: number;
  currency: string;
  category: string; // 預設分類代碼（food…）或自訂分類 id
  payment: string;
  spentAt: string; // 當地時間 "YYYY-MM-DDTHH:mm"，不轉時區
  note: string;
  lat: number | null;
  lng: number | null;
  place: string;
  photoId: string | null; // 發票／收據照片
}

export interface Trip extends SyncFields {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  currency: string; // 旅程預設幣別
}

export interface Memory extends SyncFields {
  id: string;
  tripId: string;
  photoId: string | null;
  text: string;
  tape: string; // 照片上的紙膠帶樣式：cream / wine / teal / kraft
  happenedAt: string; // "YYYY-MM-DDTHH:mm"
  lat: number | null;
  lng: number | null;
  place: string;
}

export interface Category extends SyncFields {
  id: string;
  name: string;
  color: string;
}

export interface Photo {
  id: string;
  blob: Blob | null; // 別台裝置上傳的照片，第一次看時才下載
  uploaded: Flag;
}

export interface Meta {
  key: string;
  value: string;
}

class TravelToolDB extends Dexie {
  expenses!: Table<Expense, string>;
  trips!: Table<Trip, string>;
  memories!: Table<Memory, string>;
  categories!: Table<Category, string>;
  photos!: Table<Photo, string>;
  meta!: Table<Meta, string>;

  constructor() {
    super("travel-tool");
    this.version(1).stores({
      expenses: "id, tripId, spentAt, dirty",
      trips: "id, startDate, dirty",
      memories: "id, tripId, happenedAt, dirty",
      categories: "id, dirty",
      photos: "id, uploaded",
      meta: "key",
    });
  }
}

export const db = new TravelToolDB();

export const syncTables = ["expenses", "trips", "memories", "categories"] as const;
export type SyncTable = (typeof syncTables)[number];

export const nowIso = () => new Date().toISOString();
export const newId = () => crypto.randomUUID();
