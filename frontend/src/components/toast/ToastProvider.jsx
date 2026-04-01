import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

const ToastContext = createContext(null);

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
      <path
        d="M20 6L9 17l-5-5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
      <path
        d="M18 6L6 18M6 6l12 12"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
      <path
        d="M18 6L6 18M6 6l12 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ToastCard({ toast, onClose }) {
  const isSuccess = toast.type === "success";
  const isError = toast.type === "error";

  const bg =
    isSuccess
      ? "bg-emerald-950 border-emerald-900 text-emerald-50"
      : isError
      ? "bg-red-950 border-red-900 text-red-50"
      : "bg-slate-900 border-slate-800 text-white";

  const iconWrap =
    isSuccess
      ? "bg-emerald-400 text-emerald-950"
      : isError
      ? "bg-red-400 text-red-950"
      : "bg-slate-300 text-slate-950";

  return (
    <div
      className={[
        "w-[min(520px,calc(100vw-2rem))] rounded-2xl border shadow-2xl",
        "px-5 py-4 flex items-start gap-3",
        bg,
      ].join(" ")}
      role="status"
      aria-live="polite"
    >
      <div className={["h-8 w-8 rounded-full grid place-items-center shrink-0", iconWrap].join(" ")}>
        {isSuccess ? <CheckIcon /> : isError ? <CrossIcon /> : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="font-semibold text-sm sm:text-base">{toast.title}</div>
        {toast.message ? (
          <div className="mt-1 text-sm opacity-90">{toast.message}</div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => onClose(toast.id)}
        className="shrink-0 rounded-lg p-1 hover:bg-white/10 transition"
        aria-label="Close toast"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

export function ToastProvider({ children, position = "top-center" }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (opts) => {
      const id = crypto?.randomUUID?.() ?? String(Date.now() + Math.random());

      const toast = {
        id,
        type: opts.type || "success",
        title: opts.title || "",
        message: opts.message || "",
        duration: typeof opts.duration === "number" ? opts.duration : 3000,
      };

      setToasts((prev) => {
        // stack newest on top
        return [toast, ...prev].slice(0, 4);
      });

      if (toast.duration > 0) {
        window.setTimeout(() => remove(id), toast.duration);
      }

      return id;
    },
    [remove]
  );

  const api = useMemo(
    () => ({
      show,
      remove,
      success: (title, message, duration) =>
        show({ type: "success", title, message, duration }),
      error: (title, message, duration) =>
        show({ type: "error", title, message, duration }),
    }),
    [show, remove]
  );

  const wrapperPos =
    position === "top-center"
      ? "top-5 left-1/2 -translate-x-1/2"
      : position === "top-right"
      ? "top-5 right-5"
      : "top-5 left-5";

  return (
    <ToastContext.Provider value={api}>
      {children}

      <div className={["fixed z-[9999] flex flex-col gap-3", wrapperPos].join(" ")}>
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside <ToastProvider>");
  }
  return ctx;
}