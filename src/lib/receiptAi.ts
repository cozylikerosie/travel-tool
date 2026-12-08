import { supabase } from "./supabase";
import { blobToBase64 } from "./image";

export interface ReceiptGuess {
  amount: number | null;
  currency: string | null;
  date: string | null; // YYYY-MM-DD
  time: string | null; // HH:mm
  merchant: string | null;
  category: string | null;
}

/** 呼叫 Supabase Edge Function（裡面用 Gemini 讀收據）。需要登入。 */
export async function readReceiptWithAi(blob: Blob): Promise<ReceiptGuess> {
  if (!supabase) throw new Error("supabase not configured");
  const image = await blobToBase64(blob);
  const { data, error } = await supabase.functions.invoke<ReceiptGuess>("read-receipt", {
    body: { image, mimeType: blob.type || "image/jpeg" },
  });
  if (error) throw error;
  if (!data) throw new Error("empty response");
  return data;
}
