import { PHOTO_BUCKET, supabase } from "../lib/supabase";
import { db, syncTables, type SyncTable } from "./db";

// 同步流程（登入後才會跑）：
// 1. 上傳還沒上傳的照片
// 2. 把 dirty = 1 的資料 upsert 到 Supabase（沒登入時記的帳也是 dirty，所以第一次登入就會全部上傳）
// 3. 下載其他裝置更新過的資料（依伺服器寫入時間 server_updated_at，不受手機時鐘誤差影響）；兩邊都改過時，以 updatedAt 較新的為準
// 每筆資料的 id 是 UUID，重複上傳只會覆蓋同一筆，不會變成兩筆。

const columns: Record<SyncTable, [string, string][]> = {
  expenses: [
    ["id", "id"], ["tripId", "trip_id"], ["amount", "amount"], ["currency", "currency"],
    ["category", "category"], ["payment", "payment"], ["spentAt", "spent_at"], ["note", "note"],
    ["lat", "lat"], ["lng", "lng"], ["place", "place"], ["photoId", "photo_id"],
  ],
  trips: [
    ["id", "id"], ["name", "name"], ["startDate", "start_date"], ["endDate", "end_date"], ["currency", "currency"],
  ],
  memories: [
    ["id", "id"], ["tripId", "trip_id"], ["photoId", "photo_id"], ["text", "text"], ["tape", "tape"],
    ["happenedAt", "happened_at"], ["lat", "lat"], ["lng", "lng"], ["place", "place"],
  ],
  categories: [["id", "id"], ["name", "name"], ["color", "color"]],
};

type Row = Record<string, unknown>;

function toRemote(table: SyncTable, row: Row, uid: string): Row {
  const out: Row = { user_id: uid, updated_at: row.updatedAt, deleted: row.deleted === 1 };
  for (const [local, remote] of columns[table]) out[remote] = row[local] ?? null;
  return out;
}

function fromRemote(table: SyncTable, row: Row): Row {
  const out: Row = {
    updatedAt: new Date(String(row.updated_at)).toISOString(),
    deleted: row.deleted ? 1 : 0,
    dirty: 0,
  };
  for (const [local, remote] of columns[table]) out[local] = row[remote];
  if (table === "expenses") out.amount = Number(row.amount);
  return out;
}

export const photoPath = (uid: string, photoId: string) => `${uid}/${photoId}.jpg`;

// ── 狀態（給設定頁顯示） ─────────────────────────────
export type SyncState = { status: "off" | "idle" | "syncing" | "error"; lastSyncedAt: string | null; error?: string };
let state: SyncState = { status: "off", lastSyncedAt: null };
const listeners = new Set<() => void>();
const setState = (patch: Partial<SyncState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
export const syncStore = {
  get: () => state,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

// ── 觸發 ─────────────────────────────────────────
let uid: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
let pending = false;

export async function setSyncUser(next: string | null) {
  uid = next;
  if (!next) {
    setState({ status: "off" });
    return;
  }
  // 本機資料若屬於另一個帳號，先清掉，避免混在一起；沒有擁有者（沒登入時記的）就歸給這個帳號
  const owner = await db.meta.get("owner");
  if (owner && owner.value !== next) await clearLocalData();
  await db.meta.put({ key: "owner", value: next });
  setState({ status: "idle" });
  await runSync();
}

/** 資料有變動時呼叫；短時間內多次變動只同步一次 */
export function requestSync() {
  if (!uid || !supabase) return;
  clearTimeout(timer);
  timer = setTimeout(() => void runSync(), 800);
}

export function runSync(): Promise<void> {
  if (!uid || !supabase) return Promise.resolve();
  if (running) {
    pending = true;
    return running;
  }
  running = (async () => {
    setState({ status: "syncing", error: undefined });
    try {
      await syncOnce(uid!);
      setState({ status: "idle", lastSyncedAt: new Date().toISOString() });
    } catch (e) {
      setState({ status: "error", error: e instanceof Error ? e.message : String(e) });
    } finally {
      running = null;
      if (pending) {
        pending = false;
        void runSync();
      }
    }
  })();
  return running;
}

async function syncOnce(userId: string) {
  const sb = supabase!;

  // 1. 照片
  const photos = await db.photos.where("uploaded").equals(0).toArray();
  for (const p of photos) {
    if (!p.blob) continue;
    const { error } = await sb.storage
      .from(PHOTO_BUCKET)
      .upload(photoPath(userId, p.id), p.blob, { upsert: true, contentType: p.blob.type || "image/jpeg" });
    if (error) throw error;
    await db.photos.update(p.id, { uploaded: 1 });
  }

  for (const table of syncTables) {
    const local = db.table<Row, string>(table);

    // 2. 上傳
    const dirty = await local.where("dirty").equals(1).toArray();
    if (dirty.length) {
      const { error } = await sb.from(table).upsert(dirty.map((r) => toRemote(table, r, userId)));
      if (error) throw error;
      await db.transaction("rw", local, async () => {
        for (const r of dirty) {
          const cur = await local.get(r.id as string);
          // 上傳途中又被改過就保持 dirty，下次再傳
          if (cur && cur.updatedAt === r.updatedAt) await local.update(r.id as string, { dirty: 0 });
        }
      });
    }

    // 3. 下載
    const metaKey = `pulled:${userId}:${table}`;
    let since = (await db.meta.get(metaKey))?.value ?? "1970-01-01T00:00:00Z";
    for (;;) {
      const { data, error } = await sb
        .from(table)
        .select("*")
        .gt("server_updated_at", since)
        .order("server_updated_at")
        .limit(500);
      if (error) throw error;
      if (!data.length) break;
      await db.transaction("rw", local, async () => {
        for (const remote of data as Row[]) {
          const incoming = fromRemote(table, remote);
          const cur = await local.get(incoming.id as string);
          if (cur && cur.dirty === 1 && String(cur.updatedAt) > String(incoming.updatedAt)) continue;
          await local.put(incoming);
        }
      });
      since = String((data[data.length - 1] as Row).server_updated_at);
      await db.meta.put({ key: metaKey, value: since });
      if (data.length < 500) break;
    }
  }
}

/** 取得照片：本機有就用本機的，沒有就從雲端下載並存起來 */
export async function loadPhoto(photoId: string): Promise<Blob | null> {
  const local = await db.photos.get(photoId);
  if (local?.blob) return local.blob;
  if (!uid || !supabase) return null;
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(photoPath(uid, photoId));
  if (error || !data) return null;
  await db.photos.put({ id: photoId, blob: data, uploaded: 1 });
  return data;
}

export async function countUnsynced(): Promise<number> {
  let n = await db.photos.where("uploaded").equals(0).count();
  for (const t of syncTables) n += await db.table(t).where("dirty").equals(1).count();
  return n;
}

export async function clearLocalData() {
  await db.transaction("rw", [...syncTables.map((t) => db.table(t)), db.photos, db.meta], async () => {
    for (const t of syncTables) await db.table(t).clear();
    await db.photos.clear();
    await db.meta.clear();
  });
}
