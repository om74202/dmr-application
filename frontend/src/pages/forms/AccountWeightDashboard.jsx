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

const FORM_KEY = "finished-goods";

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

function emptyForm() {
  return { ethanolKl: 0, wetcakeMt: 0, ddgsMt: 0 };
}

function useDebouncedCallback(fn, delayMs) {
  const tRef = useRef(null);
  return (...args) => {
    if (tRef.current) clearTimeout(tRef.current);
    tRef.current = setTimeout(() => fn(...args), delayMs);
  };
}

export default function AccountWeightDashboard() {
  const toast = useToast();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [status, setStatus] = useState("DRAFT"); // DRAFT | SUBMITTED | LOCKED
  const isReadOnly = status !== "DRAFT";

  const [form, setForm] = useState(emptyForm);

  const todayDate = useMemo(() => new Date(), []);
  const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

  const dateLabel = useMemo(() => {
    return todayDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "2-digit",
    });
  }, [todayDate]);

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

  /* -------------------- LOAD TODAY SAVED DATA -------------------- */
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const submission = await getFormByDate(FORM_KEY, dateParam);

        if (!alive) return;

        // Your payload shape is { form: {...} }
        if (submission?.payload?.form) {
          setForm(submission.payload.form);
        } else {
          setForm(emptyForm());
        }

        setStatus(submission?.status || "DRAFT");
      } catch (e) {
        if (!alive) return;
        toast.error("Failed to load", "Could not fetch saved data.", 2500);
        setForm(emptyForm());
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

  function setField(key, val) {
    setForm((p) => ({
      ...p,
      [key]: val === "" ? 0 : Number(val),
    }));
  }

  /* -------------------- AUTO SAVE DRAFT -------------------- */
  const debouncedSaveDraft = useDebouncedCallback(async (nextForm) => {
    try {
      if (status !== "DRAFT") return;

      const body = {
        payload: {
          form: nextForm,
          meta: { dateLabel },
        },
      };

      await saveDraft(FORM_KEY, dateParam, body);
    } catch {
      // silent
    }
  }, 600);

  useEffect(() => {
    if (loading) return;
    debouncedSaveDraft(form);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, loading]);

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
          form,
          meta: { dateLabel },
        },
      };

      const submission = await submitForm(FORM_KEY, dateParam, body);
      setStatus(submission?.status || "SUBMITTED");

      toast.success(
        "Finished goods submitted successfully!",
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
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 pt-5 pb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Finished Goods - For the Day
              </h2>
              <div className="mt-1 text-sm text-slate-500">
                {dateLabel}{" "}
                <span className="ml-2 rounded-lg border border-slate-200 px-2 py-1 text-xs">
                  {status}
                </span>
              </div>
            </div>
          </div>

          <div className="px-6 pb-4">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading...
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Ethanol (KL)
                  </label>
                  <PositiveIntInput
                    value={form.ethanolKl}
                    onChange={(v) => !isReadOnly && setField("ethanolKl", v)}
                    min={0}
                    className="text-left px-4"
                    disabled={isReadOnly}
                  />
                  <p className="text-sm text-slate-500">
                    Qty Dispatched in kiloliters
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Wetcake (DWGS) (MT)
                  </label>
                  <PositiveIntInput
                    value={form.wetcakeMt}
                    onChange={(v) => !isReadOnly && setField("wetcakeMt", v)}
                    min={0}
                    className="text-left px-4"
                    disabled={isReadOnly}
                  />
                  <p className="text-sm text-slate-500">
                    Qty Dispatched in Metric Tons
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    DDGS (MT)
                  </label>
                  <PositiveIntInput
                    value={form.ddgsMt}
                    onChange={(v) => !isReadOnly && setField("ddgsMt", v)}
                    min={0}
                    className="text-left px-4"
                    disabled={isReadOnly}
                  />
                  <p className="text-sm text-slate-500">
                    Qty Dispatched in Metric Tons
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200" />

          <div className="px-6 py-4 flex items-center justify-between gap-3">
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
        title="Finished Goods - Submission History"
        subtitle="Pick a date to view submission + history"
        date={historyDate}
        onDateChange={handleHistoryDateChange}
        loading={historyLoading}
        items={historyItems}
        sections={historySections}
      />

      <ConfirmModal
        open={confirmOpen}
        title="Submit finished goods?"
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