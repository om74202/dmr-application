

// import React, { useEffect, useMemo, useRef, useState } from "react";
// import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
// import ConfirmModal from "../../components/modals/SubmitWarning";
// import HistoryModal from "../../components/history/HistoricalModal";
// import { useToast } from "../../components/toast/ToastProvider";
// import { getFormByDate, saveDraft, submitForm } from "../../../axios/formApi";



// const FORM_KEY = "omc-supply";

// const LOCATIONS = [
//   "Kurnool",
//   "Banglore",
//   "Chennai",
//   "Nandigama",
//   "Visakhapatnam",
//   "Ongole",
//   "Hydrabad",
// ];

// // Column indices in each row array (7 inputs)
// const COL = {
//   BPCL_DFG: 0,
//   BPCL_FCI: 1,
//   BPCL_NORMAL: 2,
//   HPCL_FCI: 3,
//   HPCL_NORMAL: 4,
//   IOCL_FCI: 5,
//   IOCL_NORMAL: 6,
// };

// function formatDateYYYYMMDD(d) {
//   const y = d.getFullYear();
//   const m = String(d.getMonth() + 1).padStart(2, "0");
//   const day = String(d.getDate()).padStart(2, "0");
//   return `${y}-${m}-${day}`;
// }

// function makeEmptyValues() {
//   return Array.from({ length: LOCATIONS.length }, () =>
//     Array.from({ length: 7 }, () => 0)
//   );
// }

// // small debounce helper
// function useDebouncedCallback(fn, delayMs) {
//   const tRef = useRef(null);

//   return (...args) => {
//     if (tRef.current) clearTimeout(tRef.current);
//     tRef.current = setTimeout(() => fn(...args), delayMs);
//   };
// }

// export default function SalesDashboard() {
//   const toast = useToast();

//   const [historyOpen, setHistoryOpen] = useState(false);
//   const [confirmOpen, setConfirmOpen] = useState(false);

//   const [loading, setLoading] = useState(true);
//   const [submitting, setSubmitting] = useState(false);

//   // For history modal items
//   const [historyItems, setHistoryItems] = useState([]);
//   const [historyLoading, setHistoryLoading] = useState(false);

//   // values[rowIndex][colIndex]
//   const [values, setValues] = useState(makeEmptyValues);

//   // For optional UI logic (disable after submit/lock)
//   const [status, setStatus] = useState("DRAFT"); // DRAFT | SUBMITTED | LOCKED

//   const todayDate = useMemo(() => new Date(), []);
//   const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

//   const dateLabel = useMemo(() => {
//     return todayDate.toLocaleDateString(undefined, {
//       year: "numeric",
//       month: "long",
//       day: "2-digit",
//     });
//   }, [todayDate]);

//   // Load saved submission for today
//   useEffect(() => {
//     let alive = true;

//     async function load() {
//       try {
//         setLoading(true);
//         const submission = await getFormByDate(FORM_KEY, dateParam);

//         if (!alive) return;

//         if (submission?.payload?.rows && Array.isArray(submission.payload.rows)) {
//           setValues(submission.payload.rows);
//         } else {
//           setValues(makeEmptyValues());
//         }

//         setStatus(submission?.status || "DRAFT");
//       } catch (e) {
//         if (!alive) return;
//         toast.error("Failed to load", "Could not fetch saved data.", 2500);
//         setValues(makeEmptyValues());
//         setStatus("DRAFT");
//       } finally {
//         if (alive) setLoading(false);
//       }
//     }

//     load();
//     return () => {
//       alive = false;
//     };
//   }, [dateParam, toast]);

//   function setCell(rIdx, cIdx, nextVal) {
//     setValues((prev) => {
//       const copy = prev.map((row) => row.slice());
//       copy[rIdx][cIdx] = nextVal === "" ? 0 : Number(nextVal);
//       return copy;
//     });
//   }

//   function rowTotalFci(row) {
//     const bpclFci = Number(row[COL.BPCL_FCI] || 0);
//     const hpclFci = Number(row[COL.HPCL_FCI] || 0);
//     const ioclFci = Number(row[COL.IOCL_FCI] || 0);
//     return bpclFci + hpclFci + ioclFci;
//   }

//   // OPTIONAL: auto-save draft while typing (debounced)
//   const debouncedSaveDraft = useDebouncedCallback(async (nextValues) => {
//     try {
//       // If already submitted/locked, skip autosave
//       if (status !== "DRAFT") return;

//       const body = {
//         payload: {
//           rows: nextValues,
//           meta: { dateLabel, locations: LOCATIONS },
//         },
//       };

//       await saveDraft(FORM_KEY, dateParam, body);
//       // no toast (avoid spam)
//     } catch (e) {
//       // silent (or show minimal)
//       // toast.error("Draft save failed", "Will retry as you continue.", 2000);
//     }
//   }, 600);

//   // Trigger draft save when values change (optional)
//   useEffect(() => {
//     if (loading) return;
//     debouncedSaveDraft(values);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [values, loading]);

//   async function handleSubmit() {
//     setConfirmOpen(false);

//     if (status !== "DRAFT") {
//       toast.error("Not allowed", "This form is already submitted/locked.", 2500);
//       return;
//     }

//     try {
//       setSubmitting(true);

//       const body = {
//         payload: {
//           rows: values,
//           meta: { dateLabel, locations: LOCATIONS },
//         },
//       };

//       const submission = await submitForm(FORM_KEY, dateParam, body);

//       setStatus(submission?.status || "SUBMITTED");

//       toast.success(
//         "OMC Supply data submitted successfully!",
//         "Data has been saved to history and cannot be edited.",
//         3200
//       );
//     } catch (e) {
//       toast.error("Submission failed!", "Please try again.", 3500);
//     } finally {
//       setSubmitting(false);
//     }
//   }

//   async function openHistory() {
//     setHistoryOpen(true);

//     try {
//       setHistoryLoading(true);

//       // Your backend history is DATE-SCOPED.
//       // It returns events for this formKey + dateParam.
//       const events = await getSubmissionHistory(FORM_KEY, dateParam);

//       // Adapt into whatever your HistoryModal expects.
//       // Common shape: { title, subtitle, when, by, message }
//       const items = (events || []).map((ev) => ({
//         id: ev.id,
//         type: ev.type,
//         message: ev.message || "",
//         when: ev.createdAt,
//         actor: ev.actor?.username || "System",
//         role: ev.actor?.role || "",
//         department: ev.actor?.department || "",
//         diff: ev.diff,
//       }));

//       setHistoryItems(items);
//     } catch (e) {
//       toast.error("Failed to load history", "Please try again.", 2500);
//       setHistoryItems([]);
//     } finally {
//       setHistoryLoading(false);
//     }
//   }

//   const isReadOnly = status !== "DRAFT";

//   return (
//     <div className="min-h-screen bg-slate-50">
//       <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
//         <div className="bg-white border border-slate-200 rounded-2xl shadow-sm">
//           <div className="px-6 pt-3 flex items-center justify-between">
//             <h2 className="text-base font-semibold text-slate-900">
//               OMC Supply Data
//             </h2>
//             <div className="text-sm text-slate-500">
//               {dateLabel}{" "}
//               <span className="ml-2 rounded-lg border border-slate-200 px-2 py-1 text-xs">
//                 {status}
//               </span>
//             </div>
//           </div>

//           <div className="px-6 py-3 overflow-x-auto">
//             {loading ? (
//               <div className="py-10 text-center text-sm text-slate-500">
//                 Loading...
//               </div>
//             ) : (
//               <table className="min-w-[1100px] w-full border-separate border-spacing-y-1">
//                 <thead>
//                   <tr className="text-sm text-slate-800">
//                     <th
//                       rowSpan={2}
//                       className="px-2 py-2 text-left font-semibold w-[18%]"
//                     >
//                       Location
//                     </th>

//                     <th
//                       colSpan={3}
//                       className="px-2 py-2 text-center font-semibold rounded-tl-xl bg-sky-50 border border-slate-200"
//                     >
//                       BPCL
//                     </th>
//                     <th
//                       colSpan={2}
//                       className="px-2 py-2 text-center font-semibold bg-emerald-50 border border-slate-200"
//                     >
//                       HPCL
//                     </th>
//                     <th
//                       colSpan={2}
//                       className="px-2 py-2 text-center font-semibold bg-orange-50 border border-slate-200"
//                     >
//                       IOCL
//                     </th>

//                     <th
//                       rowSpan={2}
//                       className="px-2 py-2 text-center font-semibold w-[10%] bg-purple-50 border border-slate-200 rounded-tr-xl"
//                     >
//                       Total FCI
//                     </th>
//                   </tr>

//                   <tr className="text-xs text-slate-600">
//                     <th className="px-2 py-2 text-center bg-sky-50 border border-slate-200">
//                       DFG Grain
//                     </th>
//                     <th className="px-2 py-2 text-center bg-sky-50 border border-slate-200">
//                       FCI Grain
//                     </th>
//                     <th className="px-2 py-2 text-center bg-sky-50 border border-slate-200">
//                       Normal Grain
//                     </th>

//                     <th className="px-2 py-2 text-center bg-emerald-50 border border-slate-200">
//                       FCI Grain
//                     </th>
//                     <th className="px-2 py-2 text-center bg-emerald-50 border border-slate-200">
//                       Normal Grain
//                     </th>

//                     <th className="px-2 py-2 text-center bg-orange-50 border border-slate-200">
//                       FCI Grain
//                     </th>
//                     <th className="px-2 py-2 text-center bg-orange-50 border border-slate-200">
//                       Normal Grain
//                     </th>
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {LOCATIONS.map((loc, rIdx) => {
//                     const totalFci = rowTotalFci(values[rIdx]);
//                     return (
//                       <tr key={loc} className="border-t border-slate-200">
//                         <td className="px-2 py-2">
//                           <div className="text-sm font-medium text-slate-800">
//                             {loc}
//                           </div>
//                         </td>

//                         {/* BPCL */}
//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={values[rIdx][COL.BPCL_DFG]}
//                             onChange={(v) => !isReadOnly && setCell(rIdx, COL.BPCL_DFG, v)}
//                             min={0}
//                             disabled={isReadOnly}
//                           />
//                         </td>
//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={values[rIdx][COL.BPCL_FCI]}
//                             onChange={(v) => !isReadOnly && setCell(rIdx, COL.BPCL_FCI, v)}
//                             min={0}
//                             disabled={isReadOnly}
//                           />
//                         </td>
//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={values[rIdx][COL.BPCL_NORMAL]}
//                             onChange={(v) => !isReadOnly && setCell(rIdx, COL.BPCL_NORMAL, v)}
//                             min={0}
//                             disabled={isReadOnly}
//                           />
//                         </td>

//                         {/* HPCL */}
//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={values[rIdx][COL.HPCL_FCI]}
//                             onChange={(v) => !isReadOnly && setCell(rIdx, COL.HPCL_FCI, v)}
//                             min={0}
//                             disabled={isReadOnly}
//                           />
//                         </td>
//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={values[rIdx][COL.HPCL_NORMAL]}
//                             onChange={(v) => !isReadOnly && setCell(rIdx, COL.HPCL_NORMAL, v)}
//                             min={0}
//                             disabled={isReadOnly}
//                           />
//                         </td>

//                         {/* IOCL */}
//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={values[rIdx][COL.IOCL_FCI]}
//                             onChange={(v) => !isReadOnly && setCell(rIdx, COL.IOCL_FCI, v)}
//                             min={0}
//                             disabled={isReadOnly}
//                           />
//                         </td>
//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={values[rIdx][COL.IOCL_NORMAL]}
//                             onChange={(v) => !isReadOnly && setCell(rIdx, COL.IOCL_NORMAL, v)}
//                             min={0}
//                             disabled={isReadOnly}
//                           />
//                         </td>

//                         {/* Total FCI */}
//                         <td className="px-2 py-1">
//                           <div className="h-10 rounded-xl bg-purple-50 border border-slate-200 grid place-items-center text-sm font-semibold text-slate-900">
//                             {totalFci.toFixed(2)}
//                           </div>
//                         </td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             )}
//           </div>

//           <div className="px-6 pb-6 flex items-center justify-between gap-3">
//             <button
//               type="button"
//               onClick={openHistory}
//               className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
//             >
//               View History
//             </button>

//             <button
//               type="button"
//               onClick={() => setConfirmOpen(true)}
//               className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-50"
//               disabled={loading || submitting || isReadOnly}
//               title={isReadOnly ? "Already submitted/locked" : ""}
//             >
//               {submitting ? "Submitting..." : "Submit Data"}
//             </button>
//           </div>
//         </div>
//       </main>

//       <HistoryModal
//         open={historyOpen}
//         onClose={() => setHistoryOpen(false)}
//         title="OMC Supply Data - Submission History"
//         subtitle={
//           historyLoading
//             ? "Loading history..."
//             : "Showing events for this date (backend is date-based)."
//         }
//         items={historyItems}
//       />

//       <ConfirmModal
//         open={confirmOpen}
//         title="Submit OMC Supply data?"
//         description="Once submitted, the data will be saved to history and cannot be edited."
//         confirmText="Yes, Submit"
//         cancelText="Cancel"
//         confirmVariant="danger"
//         onCancel={() => setConfirmOpen(false)}
//         onConfirm={handleSubmit}
//       />
//     </div>
//   );
// }

import React, { useEffect, useMemo, useRef, useState } from "react";
import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
import ConfirmModal from "../../components/modals/SubmitWarning";
import HistoryModal from "../../components/history/HistoricalModal";
import { useToast } from "../../components/toast/ToastProvider";
import {
  getFormByDate,
  saveDraft,
  submitForm,
  getSubmissionHistory,
} from "../../../axios/formApi";

import { buildSectionsFromPayload, mapEventsToItems } from "../../utils/history";

const FORM_KEY = "omc-supply";

const LOCATIONS = [
  "Kurnool",
  "Banglore",
  "Chennai",
  "Nandigama",
  "Visakhapatnam",
  "Ongole",
  "Hydrabad",
];

// Column indices in each row array (7 inputs)
const COL = {
  BPCL_DFG: 0,
  BPCL_FCI: 1,
  BPCL_NORMAL: 2,
  HPCL_FCI: 3,
  HPCL_NORMAL: 4,
  IOCL_FCI: 5,
  IOCL_NORMAL: 6,
};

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
  return Array.from({ length: LOCATIONS.length }, () =>
    Array.from({ length: 7 }, () => 0)
  );
}

// small debounce helper
function useDebouncedCallback(fn, delayMs) {
  const tRef = useRef(null);

  return (...args) => {
    if (tRef.current) clearTimeout(tRef.current);
    tRef.current = setTimeout(() => fn(...args), delayMs);
  };
}

export default function SalesDashboard() {
  const toast = useToast();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // values[rowIndex][colIndex]
  const [values, setValues] = useState(makeEmptyValues);

  // status: DRAFT | SUBMITTED | LOCKED
  const [status, setStatus] = useState("DRAFT");

  const todayDate = useMemo(() => new Date(), []);
  const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

  const dateLabel = useMemo(() => {
    return todayDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "2-digit",
    });
  }, [todayDate]);

  /* -------------------- HISTORY MODAL STATE -------------------- */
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

  /* -------------------- LOAD TODAY SUBMISSION -------------------- */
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

  function setCell(rIdx, cIdx, nextVal) {
    setValues((prev) => {
      const copy = prev.map((row) => row.slice());
      copy[rIdx][cIdx] = nextVal === "" ? 0 : Number(nextVal);
      return copy;
    });
  }

  function rowTotalFci(row) {
    const bpclFci = Number(row[COL.BPCL_FCI] || 0);
    const hpclFci = Number(row[COL.HPCL_FCI] || 0);
    const ioclFci = Number(row[COL.IOCL_FCI] || 0);
    return bpclFci + hpclFci + ioclFci;
  }

  const isReadOnly = status !== "DRAFT";

  /* -------------------- AUTO SAVE DRAFT (DEBOUNCED) -------------------- */
  const debouncedSaveDraft = useDebouncedCallback(async (nextValues) => {
    try {
      if (status !== "DRAFT") return;

      const body = {
        payload: {
          rows: nextValues,
          meta: { dateLabel, locations: LOCATIONS },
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
          rows: values,
          meta: { dateLabel, locations: LOCATIONS },
        },
      };

      const submission = await submitForm(FORM_KEY, dateParam, body);
      setStatus(submission?.status || "SUBMITTED");

      toast.success(
        "OMC Supply data submitted successfully!",
        "Data has been saved to history and cannot be edited.",
        3200
      );

      // Optional: refresh history if modal is open (today)
      // if (historyOpen) await loadHistoryForDate(historyDate);
    } catch {
      toast.error("Submission failed!", "Please try again.", 3500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="px-6 pt-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              OMC Supply Data
            </h2>
            <div className="text-sm text-slate-500">
              {dateLabel}{" "}
              <span className="ml-2 rounded-lg border border-slate-200 px-2 py-1 text-xs">
                {status}
              </span>
            </div>
          </div>

          <div className="px-6 py-3 overflow-x-auto">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading...
              </div>
            ) : (
              <table className="min-w-[1100px] w-full border-separate border-spacing-y-1">
                <thead>
                  <tr className="text-sm text-slate-800">
                    <th
                      rowSpan={2}
                      className="px-2 py-2 text-left font-semibold w-[18%]"
                    >
                      Location
                    </th>

                    <th
                      colSpan={3}
                      className="px-2 py-2 text-center font-semibold rounded-tl-xl bg-sky-50 border border-slate-200"
                    >
                      BPCL
                    </th>
                    <th
                      colSpan={2}
                      className="px-2 py-2 text-center font-semibold bg-emerald-50 border border-slate-200"
                    >
                      HPCL
                    </th>
                    <th
                      colSpan={2}
                      className="px-2 py-2 text-center font-semibold bg-orange-50 border border-slate-200"
                    >
                      IOCL
                    </th>

                    <th
                      rowSpan={2}
                      className="px-2 py-2 text-center font-semibold w-[10%] bg-purple-50 border border-slate-200 rounded-tr-xl"
                    >
                      Total FCI
                    </th>
                  </tr>

                  <tr className="text-xs text-slate-600">
                    <th className="px-2 py-2 text-center bg-sky-50 border border-slate-200">
                      DFG Grain
                    </th>
                    <th className="px-2 py-2 text-center bg-sky-50 border border-slate-200">
                      FCI Grain
                    </th>
                    <th className="px-2 py-2 text-center bg-sky-50 border border-slate-200">
                      Normal Grain
                    </th>

                    <th className="px-2 py-2 text-center bg-emerald-50 border border-slate-200">
                      FCI Grain
                    </th>
                    <th className="px-2 py-2 text-center bg-emerald-50 border border-slate-200">
                      Normal Grain
                    </th>

                    <th className="px-2 py-2 text-center bg-orange-50 border border-slate-200">
                      FCI Grain
                    </th>
                    <th className="px-2 py-2 text-center bg-orange-50 border border-slate-200">
                      Normal Grain
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {LOCATIONS.map((loc, rIdx) => {
                    const totalFci = rowTotalFci(values[rIdx]);
                    return (
                      <tr key={loc} className="border-t border-slate-200">
                        <td className="px-2 py-2">
                          <div className="text-sm font-medium text-slate-800">
                            {loc}
                          </div>
                        </td>

                        {/* BPCL */}
                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={values[rIdx][COL.BPCL_DFG]}
                            onChange={(v) => !isReadOnly && setCell(rIdx, COL.BPCL_DFG, v)}
                            min={0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={values[rIdx][COL.BPCL_FCI]}
                            onChange={(v) => !isReadOnly && setCell(rIdx, COL.BPCL_FCI, v)}
                            min={0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={values[rIdx][COL.BPCL_NORMAL]}
                            onChange={(v) => !isReadOnly && setCell(rIdx, COL.BPCL_NORMAL, v)}
                            min={0}
                            disabled={isReadOnly}
                          />
                        </td>

                        {/* HPCL */}
                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={values[rIdx][COL.HPCL_FCI]}
                            onChange={(v) => !isReadOnly && setCell(rIdx, COL.HPCL_FCI, v)}
                            min={0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={values[rIdx][COL.HPCL_NORMAL]}
                            onChange={(v) => !isReadOnly && setCell(rIdx, COL.HPCL_NORMAL, v)}
                            min={0}
                            disabled={isReadOnly}
                          />
                        </td>

                        {/* IOCL */}
                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={values[rIdx][COL.IOCL_FCI]}
                            onChange={(v) => !isReadOnly && setCell(rIdx, COL.IOCL_FCI, v)}
                            min={0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={values[rIdx][COL.IOCL_NORMAL]}
                            onChange={(v) => !isReadOnly && setCell(rIdx, COL.IOCL_NORMAL, v)}
                            min={0}
                            disabled={isReadOnly}
                          />
                        </td>

                        {/* Total FCI */}
                        <td className="px-2 py-1">
                          <div className="h-10 rounded-xl bg-purple-50 border border-slate-200 grid place-items-center text-sm font-semibold text-slate-900">
                            {totalFci.toFixed(2)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
        title="OMC Supply Data - Submission History"
        subtitle="Pick a date to view submission + history"
        date={historyDate}
        onDateChange={handleHistoryDateChange}
        loading={historyLoading}
        items={historyItems}
        sections={historySections}
      />

      <ConfirmModal
        open={confirmOpen}
        title="Submit OMC Supply data?"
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