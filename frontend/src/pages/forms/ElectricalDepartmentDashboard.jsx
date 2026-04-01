import React, { useEffect, useMemo, useRef, useState } from "react";
import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
import HistoryModal from "../../components/history/HistoricalModal";
import ConfirmModal from "../../components/modals/SubmitWarning";
import { useToast } from "../../components/toast/ToastProvider";
import {
  getFormByDate,
  saveDraft,
  submitForm,
  getSubmissionHistory,
} from "../../../axios/formApi";

import { mapEventsToItems } from "../../utils/history";
import { buildSectionsFromPayload } from "../../utils/history";

const FORM_KEY = "electricity-consumption";

const EQUIPMENT = [
  "Turbine Generator Power",
  "Power Plant Auxiliaries",
  "Distillery Feeder",
  "MPEB Power (Plant Side)",
  "MPEB-River Side",
  "DG Power 1250 KVA",
  "DG Power 625 KVA",
  "DG Power 62.5KVA-1",
  "DG Power 62.5KVA-2",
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
  return EQUIPMENT.map(() => ({ opening: 0, closing: 0 }));
}

function useDebouncedCallback(fn, delayMs) {
  const tRef = useRef(null);
  return (...args) => {
    if (tRef.current) clearTimeout(tRef.current);
    tRef.current = setTimeout(() => fn(...args), delayMs);
  };
}

export default function ElectricityDepartmentDashboard() {
  const toast = useToast();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // DRAFT | SUBMITTED | LOCKED
  const [status, setStatus] = useState("DRAFT");

  // values[rowIndex] = { opening, closing }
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

  function consumptionForRowFrom(vals, rIdx) {
    const opening = Number(vals[rIdx]?.opening || 0);
    const closing = Number(vals[rIdx]?.closing || 0);
    return closing - opening;
  }

  function totalConsumptionFrom(vals) {
    return vals.reduce((sum, _, idx) => sum + consumptionForRowFrom(vals, idx), 0);
  }

  function setCell(rIdx, key, nextVal) {
    setValues((prev) => {
      const copy = prev.map((r) => ({ ...r }));
      copy[rIdx][key] = nextVal === "" ? 0 : Number(nextVal);
      return copy;
    });
  }

  const totalConsumption = useMemo(() => totalConsumptionFrom(values), [values]);
  const hasNegativeConsumption = useMemo(
    () => values.some((_, idx) => consumptionForRowFrom(values, idx) < 0),
    [values]
  );

  // Load today submission
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const submission = await getFormByDate(FORM_KEY, dateParam);

        if (!alive) return;

        if (submission?.payload?.rows && Array.isArray(submission.payload.rows)) {
          setValues(submission.payload.rows);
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

  const isReadOnly = status !== "DRAFT";

  // Auto-save draft (debounced)
  const debouncedSaveDraft = useDebouncedCallback(async (nextValues) => {
    try {
      if (status !== "DRAFT") return;

      const rows = EQUIPMENT.map((name, idx) => {
        const opening = Number(nextValues[idx]?.opening || 0);
        const closing = Number(nextValues[idx]?.closing || 0);
        return {
          equipment: name,
          opening,
          closing,
          consumption: closing - opening,
        };
      });

      const body = {
        payload: {
          rows: nextValues, // raw inputs for re-hydration
          computed: {
            rows,
            totalConsumption: totalConsumptionFrom(nextValues),
          },
          meta: { dateLabel, equipment: EQUIPMENT },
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

  async function handleSubmit() {
    setConfirmOpen(false);

    if (hasNegativeConsumption) {
      toast.error(
        "Fix negative consumption",
        "Closing reading must be greater than or equal to opening for all rows.",
        2500
      );
      return;
    }

    if (status !== "DRAFT") {
      toast.error("Not allowed", "This form is already submitted/locked.", 2500);
      return;
    }

    try {
      setSubmitting(true);

      const computedRows = EQUIPMENT.map((name, idx) => {
        const opening = Number(values[idx]?.opening || 0);
        const closing = Number(values[idx]?.closing || 0);
        return {
          equipment: name,
          opening,
          closing,
          consumption: closing - opening,
        };
      });

      const body = {
        payload: {
          rows: values, // raw inputs
          computed: {
            rows: computedRows,
            totalConsumption,
          },
          meta: { dateLabel, equipment: EQUIPMENT },
        },
      };

      const submission = await submitForm(FORM_KEY, dateParam, body);
      setStatus(submission?.status || "SUBMITTED");

      toast.success(
        "Electricity data submitted successfully!",
        "Data has been saved to history and cannot be edited.",
        3200
      );
    } catch (e) {
      toast.error("Submission failed!", "Please try again.", 3500);
    } finally {
      setSubmitting(false);
    }
  }

  /* -------------------- HISTORY MODAL SYSTEM -------------------- */
  const [historyDate, setHistoryDate] = useState(() => new Date());
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historySections, setHistorySections] = useState([]);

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

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-1">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 pt-5 pb-3 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Electricity Consumption - For the Day
              </h2>
              <div className="mt-1 text-sm text-slate-500">
                {dateLabel}{" "}
                <span className="ml-2 rounded-lg border border-slate-200 px-2 py-1 text-xs">
                  {status}
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className="text-sm text-slate-500">Total Consumption</div>
              <div className="text-xl font-semibold text-blue-600">
                {totalConsumption} kWh
              </div>
            </div>
          </div>

          <div className="px-6 pb-1 overflow-x-auto">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading...
              </div>
            ) : (
              <table className="min-w-[980px] w-full border-separate border-spacing-y-1">
                <thead>
                  <tr className="text-left text-sm text-slate-600">
                    <th className="px-2 py-2 w-[42%]">Equipment / Source</th>
                    <th className="px-2 py-2 w-[22%] text-center">
                      Opening Reading (kWh)
                    </th>
                    <th className="px-2 py-2 w-[22%] text-center">
                      Closing Reading (kWh)
                    </th>
                    <th className="px-2 py-2 w-[14%] text-center">
                      Consumption (kWh)
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {EQUIPMENT.map((name, rIdx) => {
                    const opening = Number(values[rIdx]?.opening || 0);
                    const closing = Number(values[rIdx]?.closing || 0);
                    const cons = closing - opening;
                    const isNegative = cons < 0;

                    return (
                      <React.Fragment key={name}>
                        <tr className="border-t border-slate-200">
                          <td className="px-2 py-1">
                            <div className="text-sm font-medium text-slate-800">
                              {name}
                            </div>
                          </td>

                          <td className="px-2 py-1">
                            <PositiveIntInput
                              value={opening}
                              onChange={(v) =>
                                !isReadOnly && setCell(rIdx, "opening", v)
                              }
                              min={0}
                              disabled={isReadOnly}
                            />
                          </td>

                          <td className="px-2 py-1">
                            <PositiveIntInput
                              value={closing}
                              onChange={(v) =>
                                !isReadOnly && setCell(rIdx, "closing", v)
                              }
                              min={0}
                              disabled={isReadOnly}
                            />
                          </td>

                          <td className="px-2 py-1">
                            <div
                              className={`h-10 grid place-items-center text-sm font-semibold ${
                                isNegative ? "text-red-600" : "text-blue-600"
                              }`}
                            >
                              {cons}
                            </div>
                          </td>
                        </tr>
                        {isNegative && (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-2 pt-0 pb-3 text-xs text-red-600"
                            >
                              Consumption cannot be negative. Ensure closing reading is
                              greater than or equal to opening reading.
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}

                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-4 bg-sky-50 border-t border-slate-200 text-sm font-semibold text-slate-900"
                    >
                      Total Consumption
                    </td>
                    <td className="px-3 py-4 bg-sky-50 border-t border-slate-200 text-right">
                      <span className="text-lg font-semibold text-slate-900">
                        {totalConsumption} kWh
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>

          <div className="border-t border-slate-200" />

          <div className="px-6 py-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={openHistory}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View History
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-50"
              disabled={loading || submitting || isReadOnly || hasNegativeConsumption}
              title={
                isReadOnly
                  ? "Already submitted/locked"
                  : hasNegativeConsumption
                    ? "Fix negative consumption values"
                    : ""
              }
            >
              {submitting ? "Submitting..." : "Submit Data"}
            </button>
          </div>
        </div>
      </main>

      <HistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Electricity Consumption - Submission History"
        subtitle="Pick a date to view submission + history"
        date={historyDate}
        onDateChange={handleHistoryDateChange}
        loading={historyLoading}
        items={historyItems}
        sections={historySections}
      />

      <ConfirmModal
        open={confirmOpen}
        title="Submit electricity data?"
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
