import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** 沒設定 Supabase 時為 null：App 仍可當單純的記帳工具使用 */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { flowType: "pkce" } }) : null;

export const PHOTO_BUCKET = "photos";
