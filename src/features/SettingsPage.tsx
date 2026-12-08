import { Check, LogIn, LogOut, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { useAuth } from "../app/auth";
import { CUSTOM_COLORS, useCategories } from "../data/categories";
import { deleteCategory, newId, saveCategory } from "../data/repo";
import { clearLocalData, countUnsynced, runSync, syncStore } from "../data/sync";
import { LANGS, useI18n } from "../i18n";

export function SettingsPage() {
  const { t, lang, setLang, locale } = useI18n();
  const { configured, session, signIn, signOut } = useAuth();
  const sync = useSyncExternalStore(syncStore.subscribe, syncStore.get);
  const cats = useCategories();
  const [newName, setNewName] = useState("");
  const [color, setColor] = useState(CUSTOM_COLORS[0]!);

  async function logout() {
    await runSync();
    const n = await countUnsynced();
    if (n > 0 && !confirm(t("logoutWarn", { n }))) return;
    await signOut();
    await clearLocalData();
  }

  async function addCategory() {
    if (!newName.trim()) return;
    await saveCategory({ id: newId(), name: newName.trim(), color });
    setNewName("");
  }

  const time = sync.lastSyncedAt ? new Date(sync.lastSyncedAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="border-b border-line pb-2 font-serif text-2xl font-semibold">{t("settings")}</h1>
      <section>
        <h2 className="mb-2 text-base font-semibold">{t("language")}</h2>
        <div className="flex gap-2">
          {LANGS.map((l) => (
            <button key={l.code} className={lang === l.code ? "chip-on" : "chip"} onClick={() => setLang(l.code)}>
              {l.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold">{t("account")}</h2>
        <div className="card space-y-3 p-4">
          {!configured ? (
            <p className="text-body-sm text-muted">{t("notConfigured")}</p>
          ) : session ? (
            <>
              <div className="flex items-center gap-3">
                {session.user.user_metadata.avatar_url && (
                  <img src={session.user.user_metadata.avatar_url as string} alt="" className="h-10 w-10 rounded-full" referrerPolicy="no-referrer" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{(session.user.user_metadata.full_name as string) ?? ""}</p>
                  <p className="truncate text-body-sm text-muted">{session.user.email}</p>
                </div>
              </div>
              <p className="text-body-sm text-muted">
                {sync.status === "syncing" && t("syncing")}
                {sync.status === "idle" && time && t("synced", { time })}
                {sync.status === "error" && <span className="text-danger">{t("syncError", { e: sync.error ?? "" })}</span>}
              </p>
              <div className="flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => void runSync()} disabled={sync.status === "syncing"}>
                  <RefreshCw size={16} className={sync.status === "syncing" ? "animate-spin" : ""} /> {t("syncNow")}
                </button>
                <button className="btn-ghost flex-1" onClick={() => void logout()}>
                  <LogOut size={16} /> {t("logout")}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-body-sm leading-relaxed text-muted">{t("guestNote")}</p>
              <button className="btn-primary w-full" onClick={() => void signIn()}>
                <LogIn size={18} /> {t("loginGoogle")}
              </button>
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold">{t("categories")}</h2>
        <ul className="flex flex-col">
          {cats.map((c) => (
            <li key={c.id} className="flex items-center gap-3 border-b border-rule py-2">
              <span className="h-3 w-3 rounded-full" style={{ background: c.color }} />
              <span className="flex-1 text-body">{c.name}</span>
              {c.custom ? (
                <button
                  className="p-1 text-muted"
                  aria-label={t("delete")}
                  onClick={() => confirm(t("confirmDelete")) && void deleteCategory(c.id)}
                >
                  <Trash2 size={16} />
                </button>
              ) : (
                <span className="text-label text-muted">{t("defaultLabel")}</span>
              )}
            </li>
          ))}
        </ul>
        <div className="card mt-3 space-y-3 p-4">
          <div className="flex gap-2">
            <input
              className="field"
              value={newName}
              placeholder={t("categoryName")}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void addCategory()}
            />
            <button className="btn-primary shrink-0 px-3" aria-label={t("addCategory")} disabled={!newName.trim()} onClick={() => void addCategory()}>
              <Plus size={18} />
            </button>
          </div>
          <div className="flex gap-2">
            {CUSTOM_COLORS.map((c) => (
              <button
                key={c}
                aria-label={c}
                className="flex h-6 w-6 items-center justify-center rounded-full text-white"
                style={{ background: c }}
                onClick={() => setColor(c)}
              >
                {color === c && <Check size={14} />}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
