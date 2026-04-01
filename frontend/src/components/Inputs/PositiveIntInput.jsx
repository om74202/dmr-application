import React, { useEffect, useRef } from "react";

export default function PositiveIntInput({
  value,
  onChange,
  placeholder = "0",
  disabled = false,
  className = "",
  min = 0,
}) {
  const ref = useRef(null);

  // Ensure controlled value is always digits only (or empty)
  const safeValue =
    value === null || value === undefined
      ? ""
      : String(value).replace(/[^\d]/g, "");

  useEffect(() => {
    // If parent accidentally passes non-digits, normalize back
    if (String(value ?? "") !== safeValue) {
      onChange?.(safeValue === "" ? "" : Number(safeValue));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function commit(nextRaw) {
    const digitsOnly = String(nextRaw ?? "").replace(/[^\d]/g, "");

    if (digitsOnly === "") {
      onChange?.("");
      return;
    }

    const asNum = Number(digitsOnly);
    if (!Number.isFinite(asNum)) return;

    onChange?.(Math.max(min, asNum));
  }

  function handleKeyDown(e) {
    const blockedKeys = ["e", "E", "+", "-", ".", ","];
    if (blockedKeys.includes(e.key)) e.preventDefault();
  }

  function handleWheel(e) {
    // Prevent mouse wheel from changing value
    e.currentTarget.blur();
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData("text");
    if (!/^\d+$/.test(text)) {
      e.preventDefault();
      const digitsOnly = text.replace(/[^\d]/g, "");
      if (digitsOnly.length) {
        commit(digitsOnly);
      }
    }
  }

  return (
    <input
      ref={ref}
      inputMode="numeric"
      pattern="[0-9]*"
      type="text"
      value={safeValue}
      onChange={(e) => commit(e.target.value)}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onWheel={handleWheel}
      placeholder={placeholder}
      disabled={disabled}
      className={[
        "w-full h-9 rounded-xl bg-slate-100 border border-slate-200",
        "text-center text-sm text-slate-700",
        "outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-300",
        " disabled:cursor-not-allowed",
        className,
      ].join(" ")}
    />
  );
}