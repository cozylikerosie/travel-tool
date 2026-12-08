import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

/** 從底部滑出的表單面板 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/35 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="notebook-ruled max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-lg border border-line bg-paper px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky -top-3 z-10 -mx-5 mb-3 flex items-center justify-between border-b border-line bg-card px-5 py-2">
          <h2 className="font-serif text-xl font-semibold">{title}</h2>
          <button aria-label="close" className="rounded-full p-2 hover:bg-card-hi" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-body-sm text-muted">{children}</p>;
}
