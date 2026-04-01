


import React, { useEffect, useMemo, useState } from "react";
import HistoryModal from "../../components/history/HistoricalModal";
import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
import ConfirmModal from "../../components/modals/SubmitWarning";
import { useToast } from "../../components/toast/ToastProvider";
import { getFormByDate, submitForm, getSubmissionHistory } from "../../../axios/formApi";
import { buildSectionsFromPayload, mapEventsToItems } from "../../utils/history";

const FORM_KEY = "hr-attendance";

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

export default function HrDashboard() {
  const toast = useToast();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [historyDate, setHistoryDate] = useState(() => new Date());
  const [historyItems, setHistoryItems] = useState([]);
  const [historyPayload, setHistoryPayload] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historySections, setHistorySections] = useState([]);

  const [loading, setLoading] = useState(true);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  const [values, setValues] = useState(() =>
    Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 0))
  );

  const rows = [
    { label: "Contract Workers", indent: 0 },
    { label: "- Boiler & Utilities", indent: 1 },
    { label: "- Distillery", indent: 1 },
    { label: "- Unskilled Labour", indent: 1 },
    { label: "Security Guards", indent: 0 },
  ];

  const todayDate = useMemo(() => new Date(), []);
  const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

  const dateLabel = useMemo(() => {
    return todayDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "2-digit",
    });
  }, [todayDate]);

  // ✅ single history loader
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
      setHistorySections(buildSectionsFromPayload(FORM_KEY, payload)); // ✅ HERE
    } catch (e) {
      toast.error("Failed to load history", "Please try again.", 2500);
      setHistoryItems([]);
      console.log(e)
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

  // Fetch today submission (for the main form)
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const submission = await getFormByDate(FORM_KEY, dateParam);
        if (alive && submission?.payload?.rows && Array.isArray(submission.payload.rows)) {
          setValues(submission.payload.rows);
        }
        if (alive) setAlreadySubmitted(Boolean(submission));
      } catch {
        toast.error("Failed to load", "Could not fetch saved data.", 2500);
        if (alive) setAlreadySubmitted(false);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [dateParam, toast]);

  function setCell(rIdx, cIdx, nextVal) {
    setValues((prev) => {
      const copy = prev.map((row) => row.slice());
      copy[rIdx][cIdx] = nextVal === "" ? 0 : Number(nextVal);
      return copy;
    });
  }

  async function handleSubmitConfirmed() {
    setConfirmOpen(false);

    try {
      const payload = {
        rows: values,
        meta: { dateLabel },
      };

      await submitForm(FORM_KEY, dateParam, { payload });

      setAlreadySubmitted(true);

      toast.success(
        "HR data submitted successfully!",
        "Data has been saved to history and cannot be edited.",
        3200
      );
    } catch {
      toast.error("Submit failed", "Please try again.", 3000);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
                       <div className="bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="px-6 pt-2 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Attendance Summary
            </h2>
            <div className="text-sm text-slate-500">{dateLabel}</div>
          </div>

          <div className="px-6 py-3 overflow-x-auto">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading...
              </div>
            ) : (
              <table className="min-w-[900px] w-full border-separate border-spacing-y-1">
                <thead>
                  <tr className="text-left text-sm text-slate-600">
                    <th className="w-[55%] px-2">Category</th>
                    <th className="w-[13%] px-2 text-center">Strength</th>
                    <th className="w-[8%] px-2 text-center">General</th>
                    <th className="w-[8%] px-2 text-center">Shift A</th>
                    <th className="w-[8%] px-2 text-center">Shift B</th>
                    <th className="w-[8%] px-2 text-center">Shift C</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((r, rIdx) => (
                    <tr key={rIdx} className="border-t border-slate-200">
                      <td className="px-2 py-3">
                        <div
                          className="text-sm font-medium text-slate-800"
                          style={{ paddingLeft: r.indent ? 18 : 0 }}
                        >
                          {r.label}
                        </div>
                      </td>

                      {Array.from({ length: 5 }).map((_, cIdx) => (
                        <td key={cIdx} className="px-2 py-3">
                          <PositiveIntInput
                            value={values[rIdx]?.[cIdx] ?? 0}
                            onChange={(v) => setCell(rIdx, cIdx, v)}
                            min={0}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="px-6 pb-6 flex items-center justify-between gap-3">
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
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium ${
                loading || alreadySubmitted
                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                  : "bg-slate-950 text-white hover:bg-slate-900"
              }`}
              disabled={loading }
            >
              Submit Data
            </button>
          </div>

        </div>
      </main>

      <ConfirmModal
        open={confirmOpen}
        title="Submit HR data?"
        description="Once submitted, the data will be saved to history and cannot be edited."
        confirmText="Yes, Submit"
        cancelText="Cancel"
        confirmVariant="danger"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleSubmitConfirmed}
      />

<HistoryModal
  open={historyOpen}
  onClose={() => setHistoryOpen(false)}
  title="HR Department - Submission History"
  subtitle="Pick a date to view submission + history"
  date={historyDate}
  onDateChange={handleHistoryDateChange}
  loading={historyLoading}
  items={historyItems}
  sections={historySections}
/>
    </div>
  );
}
