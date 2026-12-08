import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { setSyncUser } from "../data/sync";
import { supabase } from "../lib/supabase";

interface Auth {
  configured: boolean;
  session: Session | null;
  ready: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id ?? null;
  useEffect(() => {
    void setSyncUser(uid);
  }, [uid]);

  const value: Auth = {
    configured: !!supabase,
    session,
    ready,
    signIn: async () => {
      await supabase?.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + import.meta.env.BASE_URL },
      });
    },
    signOut: async () => {
      await supabase?.auth.signOut();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("AuthProvider missing");
  return ctx;
}

/** 旅程功能要登入；本機開發且沒設定 Supabase 時也開放，方便測試 */
export function useCanUseTrips() {
  const { session, configured } = useAuth();
  return !!session || (import.meta.env.DEV && !configured);
}
