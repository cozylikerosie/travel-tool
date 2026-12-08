import { db, newId, nowIso, type Category, type Expense, type Memory, type Trip } from "./db";
import { requestSync } from "./sync";

type Draft<T> = Omit<T, "updatedAt" | "deleted" | "dirty">;

function stamp<T>(row: T) {
  return { ...row, updatedAt: nowIso(), deleted: 0 as const, dirty: 1 as const };
}

export async function saveExpense(row: Draft<Expense>) {
  await db.expenses.put(stamp(row));
  requestSync();
}

export async function saveTrip(row: Draft<Trip>) {
  await db.trips.put(stamp(row));
  requestSync();
}

export async function saveMemory(row: Draft<Memory>) {
  await db.memories.put(stamp(row));
  requestSync();
}

export async function saveCategory(row: Draft<Category>) {
  await db.categories.put(stamp(row));
  requestSync();
}

async function softDelete(table: "expenses" | "trips" | "memories" | "categories", id: string) {
  await db.table(table).update(id, { deleted: 1, dirty: 1, updatedAt: nowIso() });
}

export async function deleteExpense(id: string) {
  await softDelete("expenses", id);
  requestSync();
}

export async function deleteMemory(id: string) {
  await softDelete("memories", id);
  requestSync();
}

export async function deleteCategory(id: string) {
  await softDelete("categories", id);
  requestSync();
}

/** 刪旅程時，旅程裡的花費和回憶一起刪 */
export async function deleteTrip(id: string) {
  await db.transaction("rw", db.trips, db.expenses, db.memories, async () => {
    await softDelete("trips", id);
    const expenseIds = await db.expenses.where("tripId").equals(id).primaryKeys();
    const memoryIds = await db.memories.where("tripId").equals(id).primaryKeys();
    for (const e of expenseIds) await softDelete("expenses", e);
    for (const m of memoryIds) await softDelete("memories", m);
  });
  requestSync();
}

/** 存一張照片（已壓縮的 Blob），回傳照片 id */
export async function savePhoto(blob: Blob): Promise<string> {
  const id = newId();
  await db.photos.put({ id, blob, uploaded: 0 });
  return id;
}

export { newId };
