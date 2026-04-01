import React, { useEffect, useMemo, useRef, useState } from "react";
import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
import HistoryModal from "../../components/history/HistoricalModal";
import ConfirmModal from "../../components/modals/SubmitWarning";
import { useToast } from "../../components/toast/ToastProvider";
import { getFormByDate, getSubmissionHistory, saveDraft, submitForm } from "../../../axios/formApi";

import { mapEventsToItems } from "../../utils/history";
import { buildSectionsFromPayload } from "../../utils/history";

const FORM_KEY = "steam-power-biogas";

const ROWS = [
  { key: "steamPlant", label: "Steam Consumption at Plant", unit: "T" },
  { key: "steamMeeDryer", label: "Steam Consumption MEE/Dryer", unit: "MT" },
  { key: "powerConsumption", label: "Power Consumption", unit: "KWH" },
];

function formatDateYYYYMMDD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dateToParam(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function makeEmptyValues() {
  return {
    steamPlant: 0,
    steamMeeDryer: 0,
    powerConsumption: 0,
  };
}

function useDebouncedCallback(fn, delayMs) {
  const tRef = useRef(null);
  return (...args) => {
    if (tRef.current) clearTimeout(tRef.current);
    tRef.current = setTimeout(() => fn(...args), delayMs);
  };
}

export default function PowerPlantDashboard() {
  const toast = useToast();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [status, setStatus] = useState("DRAFT"); // DRAFT | SUBMITTED | LOCKED
  const [values, setValues] = useState(makeEmptyValues);

  const todayDate = useMemo(() => new Date(), []);
  const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

  const dateLabel = useMemo(() => {
    return todayDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "2-digit",
    });
  }, [todayDate]);

  const isReadOnly = status !== "DRAFT";

  /* -------------------- HISTORY MODAL SYSTEM -------------------- */
  const [historyDate, setHistoryDate] = useState(() => new Date());
  const [historyItems, setHistoryItems] = useState([]);
  const [historySections, setHistorySections] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function loadHistoryForDate(d) {
    const dateStr = dateToParam(d);

    setHistoryLoading(true);
    try {
      const [events, submission] = await Promise.all([
        getSubmissionHistory(FORM_KEY, dateStr),
        getFormByDate(FORM_KEY, dateStr),
      ]);

      setHistoryItems(mapEventsToItems(events));

      const payload = submission?.payload || null;
      setHistorySections(buildSectionsFromPayload(FORM_KEY, payload));
      console.log(buildSectionsFromPayload(FORM_KEY, payload),payload)
    } catch (e) {
      toast.error("Failed to load history", "Please try again.", 2500);
      setHistoryItems([]);
      setHistorySections([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function openHistory() {
    setHistoryOpen(true);
    await loadHistoryForDate(historyDate);
  }

  async function handleHistoryDateChange(nextDate) {
    setHistoryDate(nextDate);
    await loadHistoryForDate(nextDate);
  }

  /* -------------------- LOAD TODAY SUBMISSION -------------------- */
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const submission = await getFormByDate(FORM_KEY, dateParam);

        if (!alive) return;

        // Your payload shape is { values: {...} }
        if (submission?.payload?.values) {
          setValues(submission.payload.values);
        } else {
          setValues(makeEmptyValues());
        }

        setStatus(submission?.status || "DRAFT");
      } catch (e) {
        if (!alive) return;
        toast.error("Failed to load", "Could not fetch saved data.", 2500);
        setValues(makeEmptyValues());
        setStatus("DRAFT");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [dateParam, toast]);

  function setField(key, v) {
    setValues((p) => ({
      ...p,
      [key]: v === "" ? 0 : Number(v),
    }));
  }

  /* -------------------- AUTO SAVE DRAFT -------------------- */
  const debouncedSaveDraft = useDebouncedCallback(async (nextValues) => {
    try {
      if (status !== "DRAFT") return;

      const body = {
        payload: {
          values: nextValues,
          meta: { dateLabel, rows: ROWS },
        },
      };

      await saveDraft(FORM_KEY, dateParam, body);
    } catch {
      // silent
    }
  }, 600);

  useEffect(() => {
    if (loading) return;
    debouncedSaveDraft(values);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, loading]);

  /* -------------------- SUBMIT -------------------- */
  async function handleSubmit() {
    setConfirmOpen(false);

    if (status !== "DRAFT") {
      toast.error("Not allowed", "This form is already submitted/locked.", 2500);
      return;
    }

    try {
      setSubmitting(true);

      const body = {
        payload: {
          values,
          meta: { dateLabel, rows: ROWS },
        },
      };

      const submission = await submitForm(FORM_KEY, dateParam, body);
      setStatus(submission?.status || "SUBMITTED");

      toast.success(
        "Data submitted successfully!",
        "Data has been saved to history and cannot be edited.",
        3200
      );
    } catch (e) {
      toast.error("Submission failed!", "Please try again.", 3500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-1">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Steam, Power &amp; Biogas - Today
            </h2>

            <div className="text-sm text-slate-500">
              {dateLabel}{" "}
              <span className="ml-2 rounded-lg border border-slate-200 px-2 py-1 text-xs">
                {status}
              </span>
            </div>
          </div>

          <div className="px-6 pb-4 overflow-x-auto">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading...
              </div>
            ) : (
              <table className="min-w-[900px] w-full border-separate border-spacing-y-1">
                <thead>
                  <tr className="text-left text-sm text-slate-600">
                    <th className="px-2 py-2 w-[70%]">Parameter</th>
                    <th className="px-2 py-2 w-[10%] text-center">Units</th>
                    <th className="px-2 py-2 w-[20%] text-center">Today</th>
                  </tr>
                </thead>

                <tbody>
                  {ROWS.map((r) => (
                    <tr key={r.key} className="border-t border-slate-200">
                      <td className="px-2 py-2">
                        <div className="text-sm font-medium text-slate-800">
                          {r.label}
                        </div>
                      </td>

                      <td className="px-2 py-2">
                        <div className="h-10 grid place-items-center text-sm text-slate-800">
                          {r.unit}
                        </div>
                      </td>

                      <td className="px-2 py-2">
                        <PositiveIntInput
                          value={values[r.key]}
                          onChange={(v) => !isReadOnly && setField(r.key, v)}
                          min={0}
                          className="text-center"
                          disabled={isReadOnly}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="border-t border-slate-200" />

          <div className="px-6 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={openHistory}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-gray-100 px-4 py-2 text-sm font-medium hover:cursor-pointer  hover:bg-gray-300"
            >
              View History
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-50"
              disabled={loading || submitting || isReadOnly}
              title={isReadOnly ? "Already submitted/locked" : ""}
            >
              {submitting ? "Submitting..." : "Submit Data"}
            </button>
          </div>
        </div>
      </main>

      <HistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Steam, Power & Biogas - Submission History"
        subtitle="Pick a date to view submission + history"
        date={historyDate}
        onDateChange={handleHistoryDateChange}
        loading={historyLoading}
        items={historyItems}
        sections={historySections}
      />

      <ConfirmModal
        open={confirmOpen}
        title="Submit data?"
        description="Once submitted, the data will be saved to history and cannot be edited."
        confirmText="Yes, Submit"
        cancelText="Cancel"
        confirmVariant="danger"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleSubmit}
      />
    </div>
  );
}