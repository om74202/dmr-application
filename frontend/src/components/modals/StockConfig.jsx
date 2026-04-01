import React, { useEffect, useMemo, useState } from "react";
import PositiveIntInput from "../Inputs/PositiveIntInput";

const DEFAULT_GROUPS = [
  { title: "Fuel", items: ["Coal", "Rice Husk"] },
  { title: "Raw Materials", items: ["Rice", "Maize"] },
  { title: "By-Product", items: ["DDGS"] },
  { title: "Product", items: ["Ethanol"] },
];

export default function StockConfigModal({
  open,
  onClose,
  onSave,
  groups = DEFAULT_GROUPS,
  initialValues,
}) {
  const seed = useMemo(() => {
    const base = {};
    for (const g of groups) {
      for (const name of g.items) {
        base[name] = { opening: 0, dispatch: 0, closing: 0 };
      }
    }
    return base;
  }, [groups]);

  const [values, setValues] = useState(seed);

  useEffect(() => {
    if (!open) return;

    setValues(() => {
      const merged = { ...seed };
      if (initialValues) {
        Object.keys(initialValues).forEach((k) => {
          const opening = Number(initialValues[k]?.opening || 0);
          const closingInput = Number(initialValues[k]?.closing || 0);
          const dispatchInput = Number(initialValues[k]?.dispatch || 0);
          const dispatch = dispatchInput || Math.max(opening - closingInput, 0);
          merged[k] = {
            opening,
            dispatch,
            closing: Math.max(opening - dispatch, 0),
          };
        });
      }
      return merged;
    });
  }, [open, seed, initialValues]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const hasDispatchError = useMemo(() => {
    if (!open) return false;
    return Object.values(values).some(
      (item) => (item?.dispatch ?? 0) > (item?.opening ?? 0)
    );
  }, [open, values]);

  if (!open) return null;

  function setCell(name, key, nextVal) {
    const numericVal = nextVal === "" ? 0 : Number(nextVal);
    setValues((prev) => ({
      ...prev,
      [name]: (() => {
        const current = prev[name] || { opening: 0, dispatch: 0, closing: 0 };
        const updated = { ...current, [key]: numericVal };
        const opening = key === "opening" ? numericVal : updated.opening;
        const dispatch = key === "dispatch" ? numericVal : updated.dispatch;
        updated.closing = Math.max(opening - dispatch, 0);
        return updated;
      })(),
    }));
  }

  function handleSave() {
    onSave?.(values);
  }

  return (
    <div className="fixed inset-0 z-[1000]">
      {/* overlay */}
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close"
      />

      {/* modal */}
      <div className="relative h-full w-full flex items-center justify-center p-4">
        <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          {/* header */}
          <div className="px-5 py-4 border-b border-slate-200">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-slate-900">
                Stock Configuration - Opening &amp; Closing Stock
              </div>

              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors grid place-items-center"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {/* table */}
          <div className="max-h-[430px] overflow-auto px-5 py-4">
            <table className="w-full border-separate border-spacing-y-2">
              <thead>
                <tr className="text-xs font-semibold text-slate-600">
                  <th className="text-left px-1">Material</th>
                  <th className="text-center px-1 w-[120px]">Opening Stock</th>
                  <th className="text-center px-1 w-[110px]">Consumed</th>
                  <th className="text-center px-1 w-[120px]">Closing Stock</th>
                </tr>
              </thead>

              <tbody>
                {groups.map((g) => (
                  <React.Fragment key={g.title}>
                    {/* Group header row */}
                    <tr>
                      <td colSpan={4} className="pt-2">
                        <div className="w-full bg-purple-50 border border-purple-100 rounded-lg px-3 py-2 text-xs font-semibold text-purple-700">
                          {g.title}
                        </div>
                      </td>
                    </tr>

                    {g.items.map((name) => {
                      const opening = values[name]?.opening ?? 0;
                      const dispatch = values[name]?.dispatch ?? 0;
                      const showError = dispatch > opening;

                      return (
                        <React.Fragment key={name}>
                          <tr>
                            <td className="px-1">
                              <div className="text-sm font-medium text-slate-800 pl-4">
                                {name}
                              </div>
                            </td>

                            <td className="px-1">
                              <PositiveIntInput
                                value={opening}
                                onChange={(v) => setCell(name, "opening", v)}
                                min={0}
                                className="h-9 rounded-lg"
                              />
                            </td>

                            <td className="px-1">
                              <PositiveIntInput
                                value={dispatch}
                                onChange={(v) => setCell(name, "dispatch", v)}
                                min={0}
                                className={`h-9 rounded-lg ${showError ? "border-red-400 focus:ring-red-500" : ""}`}
                              />
                            </td>

                            <td className="px-1">
                              <PositiveIntInput
                                value={values[name]?.closing ?? 0}
                                readOnly
                                min={0}
                                className="h-9 rounded-lg bg-slate-50"
                              />
                            </td>
                          </tr>

                          {showError && (
                            <tr>
                              <td colSpan={4} className="px-1">
                                <div className="text-xs text-red-600 pl-4 pt-1">
                                  Dispatch cannot exceed opening stock.
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* footer */}
          <div className="px-5 py-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={hasDispatchError}
              className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${
                hasDispatchError
                  ? "bg-purple-300 cursor-not-allowed"
                  : "bg-purple-600 hover:bg-purple-700"
              }`}
            >
              Save Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
