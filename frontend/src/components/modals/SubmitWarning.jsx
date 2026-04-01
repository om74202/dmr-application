import React, { useEffect } from "react";

export default function ConfirmModal({
  open,
  title = "Confirm",
  description = "",
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmVariant = "danger", // "danger" | "primary"
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onCancel?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const confirmBtn =
    confirmVariant === "danger"
      ? "bg-red-600 hover:bg-red-700"
      : "bg-slate-950 hover:bg-slate-900";

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onCancel}
        aria-label="Close"
      />
      <div className="relative h-full w-full flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200">
            <div className="text-lg font-semibold text-slate-900">{title}</div>
            {description ? (
              <div className="mt-2 text-sm text-slate-600">{description}</div>
            ) : null}
          </div>

          <div className="px-6 py-5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={["rounded-xl px-4 py-2 text-sm font-medium text-white", confirmBtn].join(" ")}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}