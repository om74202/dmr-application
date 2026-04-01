

// import React, { useEffect, useMemo, useRef, useState } from "react";
// import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
// import HistoryModal from "../../components/history/HistoricalModal";
// import ConfirmModal from "../../components/modals/SubmitWarning";
// import { useToast } from "../../components/toast/ToastProvider";
// import { getFormByDate, getSubmissionHistory, saveDraft, submitForm } from "../../../axios/formApi";



// function ChartIcon(props) {
//   return (
//     <svg viewBox="0 0 24 24" fill="none" {...props}>
//       <path
//         d="M4 20V5M4 20h16"
//         stroke="currentColor"
//         strokeWidth="2"
//         strokeLinecap="round"
//       />
//       <path
//         d="M8 16v-5M12 16V8M16 16v-3"
//         stroke="currentColor"
//         strokeWidth="2"
//         strokeLinecap="round"
//       />
//     </svg>
//   );
// }

// const FORM_KEY = "process-details"; // <-- change to your FormTemplate.key

// const TABS = [
//   { id: "production", label: "Production" },
//   { id: "parameters", label: "Parameters" },
//   { id: "wash_grain", label: "Wash & Grain" },
// ];

// const PRODUCTION_ROWS = [
//   { key: "washToRs", label: "Wash to RS", unit: "KL" },
//   { key: "rsRemainingFromWash", label: "RS Remaining from Wash", unit: "KL" },
//   { key: "rsPure", label: "R.S. (Pure)", unit: "KL" },
//   { key: "rsImpure", label: "R.S. (Impure)", unit: "KL" },
//   { key: "aaDirectWashToAlcohol", label: "Absolute Alcohol (Direct) Wash to Alcohol", unit: "KL" },
//   { key: "aaFromRsToAlcohol", label: "Absolute Alcohol (From R.S) RS to Alcohol", unit: "KL" },
//   { key: "__totalProduction__", label: "Total Production", unit: "KL", isTotal: true },
//   { key: "sdsFromAa", label: "SDS (From AA)", unit: "KL" },
//   { key: "sdsFromRs", label: "SDS (From RS)", unit: "KL" },
// ];

// const PARAM_FIELDS = [
//   { key: "starch", label: "Starch (%)" },
//   { key: "residualStarch", label: "Residual Starch (%)" },
//   { key: "residualSugar", label: "Residual Sugar (%)" },
//   { key: "alcoholInWash", label: "Alcohol in Wash (%)" },
//   { key: "strengthAvg", label: "Strength (Avg.) (%)" },
// ];

// const WASH_GRAIN_FIELDS = [
//   { key: "totalWashPrepared", label: "Total Wash Prepared (KL)" },
//   { key: "totalWashDistilledForAlcohol", label: "Total Wash Distilled for Alcohol (KL)" },
//   { key: "totalWashDistilled", label: "Total Wash Distilled (KL)" },
//   { key: "grainDistilled", label: "Grain Distilled (MT)" },
// ];

// function formatDateYYYYMMDD(d) {
//   const y = d.getFullYear();
//   const m = String(d.getMonth() + 1).padStart(2, "0");
//   const day = String(d.getDate()).padStart(2, "0");
//   return `${y}-${m}-${day}`;
// }

// function useDebouncedCallback(fn, delayMs) {
//   const tRef = useRef(null);
//   return (...args) => {
//     if (tRef.current) clearTimeout(tRef.current);
//     tRef.current = setTimeout(() => fn(...args), delayMs);
//   };
// }

// function emptyProduction() {
//   return {
//     washToRs: 0,
//     rsRemainingFromWash: 0,
//     rsPure: 0,
//     rsImpure: 0,
//     aaDirectWashToAlcohol: 0,
//     aaFromRsToAlcohol: 0,
//     sdsFromAa: 0,
//     sdsFromRs: 0,
//   };
// }
// function emptyParameters() {
//   return {
//     starch: 0,
//     residualStarch: 0,
//     residualSugar: 0,
//     alcoholInWash: 0,
//     strengthAvg: 0,
//   };
// }
// function emptyWashGrain() {
//   return {
//     totalWashPrepared: 0,
//     totalWashDistilledForAlcohol: 0,
//     totalWashDistilled: 0,
//     grainDistilled: 0,
//   };
// }

// export default function MainProduction() {
//   const toast = useToast();

//   const [tab, setTab] = useState("production");
//   const [historyOpen, setHistoryOpen] = useState(false);
//   const [confirmOpen, setConfirmOpen] = useState(false);

//   const [loading, setLoading] = useState(true);
//   const [submitting, setSubmitting] = useState(false);

//   const [historyItems, setHistoryItems] = useState([]);
//   const [historyLoading, setHistoryLoading] = useState(false);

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

//   const [production, setProduction] = useState(emptyProduction);
//   const [parameters, setParameters] = useState(emptyParameters);
//   const [washGrain, setWashGrain] = useState(emptyWashGrain);

//   function setProdField(key, v) {
//     setProduction((p) => ({ ...p, [key]: v === "" ? 0 : Number(v) }));
//   }
//   function setParamField(key, v) {
//     setParameters((p) => ({ ...p, [key]: v === "" ? 0 : Number(v) }));
//   }
//   function setWashField(key, v) {
//     setWashGrain((p) => ({ ...p, [key]: v === "" ? 0 : Number(v) }));
//   }

//   const totalProduction = useMemo(() => {
//     const a = Number(production.aaDirectWashToAlcohol || 0);
//     const b = Number(production.aaFromRsToAlcohol || 0);
//     return a + b;
//   }, [production]);

//   const isReadOnly = status !== "DRAFT";

//   // Load today's saved submission
//   useEffect(() => {
//     let alive = true;

//     async function load() {
//       try {
//         setLoading(true);
//         const submission = await getFormByDate(FORM_KEY, dateParam);

//         if (!alive) return;

//         const p = submission?.payload;

//         if (p?.tab) setTab(p.tab);
//         setProduction(p?.production || emptyProduction());
//         setParameters(p?.parameters || emptyParameters());
//         setWashGrain(p?.washGrain || emptyWashGrain());

//         setStatus(submission?.status || "DRAFT");
//       } catch (e) {
//         if (!alive) return;
//         toast.error("Failed to load", "Could not fetch saved data.", 2500);
//         setTab("production");
//         setProduction(emptyProduction());
//         setParameters(emptyParameters());
//         setWashGrain(emptyWashGrain());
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

//   // Auto-save draft (debounced)
//   const debouncedSaveDraft = useDebouncedCallback(async (nextState) => {
//     try {
//       if (status !== "DRAFT") return;

//       const body = {
//         payload: {
//           tab: nextState.tab,
//           production: nextState.production,
//           parameters: nextState.parameters,
//           washGrain: nextState.washGrain,
//           computed: { totalProduction: nextState.totalProduction },
//           meta: { dateLabel },
//         },
//       };

//       await saveDraft(FORM_KEY, dateParam, body);
//     } catch (e) {
//       // silent
//     }
//   }, 700);

//   // Save when any section changes
//   useEffect(() => {
//     if (loading) return;
//     debouncedSaveDraft({
//       tab,
//       production,
//       parameters,
//       washGrain,
//       totalProduction,
//     });
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [tab, production, parameters, washGrain, totalProduction, loading]);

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
//           tab,
//           production: { ...production, totalProduction },
//           parameters,
//           washGrain,
//           meta: { dateLabel },
//         },
//       };

//       const submission = await submitForm(FORM_KEY, dateParam, body);
//       setStatus(submission?.status || "SUBMITTED");

//       toast.success(
//         "Process details submitted successfully!",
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

//       const events = await getSubmissionHistory(FORM_KEY, dateParam);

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

//   return (
//     <div className="min-h-screen bg-slate-50">
//       <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
//         <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
//           <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-3">
//             <div className="flex items-center gap-3">
//               <div className="text-indigo-600">
//                 <ChartIcon className="h-5 w-5" />
//               </div>
//               <h2 className="text-base font-semibold text-slate-900">
//                 Process Details - Production (KL)
//               </h2>
//             </div>

//             <div className="text-sm text-slate-500">
//               {dateLabel}{" "}
//               <span className="ml-2 rounded-lg border border-slate-200 px-2 py-1 text-xs">
//                 {status}
//               </span>
//             </div>
//           </div>

//           <div className="px-6 pb-2">
//             <div className="rounded-2xl bg-slate-100 p-1 flex items-center">
//               {TABS.map((t) => {
//                 const active = tab === t.id;
//                 return (
//                   <button
//                     key={t.id}
//                     type="button"
//                     onClick={() => setTab(t.id)}
//                     className={[
//                       "flex-1 h-9 rounded-2xl text-sm font-medium transition-colors",
//                       active
//                         ? "bg-white text-slate-900 shadow-sm border border-slate-200"
//                         : "text-slate-700 hover:bg-white/70",
//                     ].join(" ")}
//                     disabled={loading}
//                   >
//                     {t.label}
//                   </button>
//                 );
//               })}
//             </div>
//           </div>

//           <div className="px-6 pb-2">
//             {loading ? (
//               <div className="py-10 text-center text-sm text-slate-500">
//                 Loading...
//               </div>
//             ) : null}

//             {!loading && tab === "production" ? (
//               <div className="overflow-x-auto">
//                 <table className="min-w-[980px] w-full border-separate border-spacing-y-1">
//                   <thead>
//                     <tr className="text-left text-sm text-slate-600">
//                       <th className="px-2 py-2 w-[55%]">Process Details</th>
//                       <th className="px-2 py-2 w-[10%] text-center">Unit</th>
//                       <th className="px-2 py-2 w-[35%] text-center">
//                         Today Quantity
//                       </th>
//                     </tr>
//                   </thead>

//                   <tbody>
//                     {PRODUCTION_ROWS.map((r) => {
//                       if (r.isTotal) {
//                         return (
//                           <tr key={r.key}>
//                             <td className="px-2 py-2 bg-emerald-50 border-t border-emerald-100 text-sm font-semibold text-slate-900">
//                               {r.label}
//                             </td>
//                             <td className="px-2 py-2 bg-emerald-50 border-t border-emerald-100 text-center text-sm text-slate-900">
//                               {r.unit}
//                             </td>
//                             <td className="px-2 py-2 bg-emerald-50 border-t border-emerald-100">
//                               <div className="h-10 rounded-xl bg-emerald-50 border border-transparent grid place-items-center text-lg font-semibold text-emerald-700">
//                                 {Number(totalProduction).toFixed(3)}
//                               </div>
//                             </td>
//                           </tr>
//                         );
//                       }

//                       return (
//                         <tr key={r.key} className="border-t border-slate-200">
//                           <td className="px-2">
//                             <div className="text-sm font-medium text-slate-800">
//                               {r.label}
//                             </div>
//                           </td>

//                           <td className="px-2">
//                             <div className="h-10 grid place-items-center text-sm text-slate-800">
//                               {r.unit}
//                             </div>
//                           </td>

//                           <td className="px-2">
//                             <PositiveIntInput
//                               value={production[r.key]}
//                               onChange={(v) =>
//                                 !isReadOnly && setProdField(r.key, v)
//                               }
//                               min={0}
//                               disabled={isReadOnly}
//                             />
//                           </td>
//                         </tr>
//                       );
//                     })}
//                   </tbody>
//                 </table>
//               </div>
//             ) : null}

//             {!loading && tab === "parameters" ? (
//               <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
//                 {PARAM_FIELDS.map((f) => (
//                   <div key={f.key} className="space-y-1">
//                     <label className="text-sm font-medium text-slate-700">
//                       {f.label}
//                     </label>
//                     <PositiveIntInput
//                       value={parameters[f.key]}
//                       onChange={(v) =>
//                         !isReadOnly && setParamField(f.key, v)
//                       }
//                       min={0}
//                       className="text-left px-4"
//                       disabled={isReadOnly}
//                     />
//                   </div>
//                 ))}
//                 <div className="hidden md:block" />
//               </div>
//             ) : null}

//             {!loading && tab === "wash_grain" ? (
//               <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
//                 {WASH_GRAIN_FIELDS.map((f) => (
//                   <div key={f.key} className="space-y-1">
//                     <label className="text-sm font-medium text-slate-700">
//                       {f.label}
//                     </label>
//                     <PositiveIntInput
//                       value={washGrain[f.key]}
//                       onChange={(v) => !isReadOnly && setWashField(f.key, v)}
//                       min={0}
//                       className="text-left px-4"
//                       disabled={isReadOnly}
//                     />
//                   </div>
//                 ))}
//               </div>
//             ) : null}
//           </div>

//           <div className="border-t border-slate-200" />

//           <div className="px-6 py-2 flex items-center justify-between gap-3">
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
//         title="Process Details - Submission History"
//         subtitle={
//           historyLoading
//             ? "Loading history..."
//             : "Showing events for this date (backend is date-based)."
//         }
//         items={historyItems}
//       />

//       <ConfirmModal
//         open={confirmOpen}
//         title="Submit process details?"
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
import HistoryModal from "../../components/history/HistoricalModal";
import ConfirmModal from "../../components/modals/SubmitWarning";
import { useToast } from "../../components/toast/ToastProvider";
import {
  getFormByDate,
  getSubmissionHistory,
  saveDraft,
  submitForm,
} from "../../../axios/formApi";

import { mapEventsToItems } from "../../utils/history";
import { buildSectionsFromPayload } from "../../utils/history";

function ChartIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M4 20V5M4 20h16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8 16v-5M12 16V8M16 16v-3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const FORM_KEY = "process-details";

const TABS = [
  { id: "production", label: "Production" },
  { id: "parameters", label: "Parameters" },
  { id: "wash_grain", label: "Wash & Grain" },
];

const PRODUCTION_ROWS = [
  { key: "washToRs", label: "Wash to RS", unit: "KL" },
  { key: "rsRemainingFromWash", label: "RS Remaining from Wash", unit: "KL" },
  { key: "rsPure", label: "R.S. (Pure)", unit: "KL" },
  { key: "rsImpure", label: "R.S. (Impure)", unit: "KL" },
  { key: "aaDirectWashToAlcohol", label: "Absolute Alcohol (Direct) Wash to Alcohol", unit: "KL" },
  { key: "aaFromRsToAlcohol", label: "Absolute Alcohol (From R.S) RS to Alcohol", unit: "KL" },
  { key: "__totalProduction__", label: "Total Production", unit: "KL", isTotal: true },
  { key: "sdsFromAa", label: "SDS (From AA)", unit: "KL" },
  { key: "sdsFromRs", label: "SDS (From RS)", unit: "KL" },
];

const PARAM_FIELDS = [
  { key: "starch", label: "Starch (%)" },
  { key: "residualStarch", label: "Residual Starch (%)" },
  { key: "residualSugar", label: "Residual Sugar (%)" },
  { key: "alcoholInWash", label: "Alcohol in Wash (%)" },
  { key: "strengthAvg", label: "Strength (Avg.) (%)" },
];

const WASH_GRAIN_FIELDS = [
  { key: "totalWashPrepared", label: "Total Wash Prepared (KL)" },
  { key: "totalWashDistilledForAlcohol", label: "Total Wash Distilled for Alcohol (KL)" },
  { key: "totalWashDistilled", label: "Total Wash Distilled (KL)" },
  { key: "grainDistilled", label: "Grain Distilled (MT)" },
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

function useDebouncedCallback(fn, delayMs) {
  const tRef = useRef(null);
  return (...args) => {
    if (tRef.current) clearTimeout(tRef.current);
    tRef.current = setTimeout(() => fn(...args), delayMs);
  };
}

function emptyProduction() {
  return {
    washToRs: 0,
    rsRemainingFromWash: 0,
    rsPure: 0,
    rsImpure: 0,
    aaDirectWashToAlcohol: 0,
    aaFromRsToAlcohol: 0,
    sdsFromAa: 0,
    sdsFromRs: 0,
  };
}
function emptyParameters() {
  return {
    starch: 0,
    residualStarch: 0,
    residualSugar: 0,
    alcoholInWash: 0,
    strengthAvg: 0,
  };
}
function emptyWashGrain() {
  return {
    totalWashPrepared: 0,
    totalWashDistilledForAlcohol: 0,
    totalWashDistilled: 0,
    grainDistilled: 0,
  };
}

export default function MainProduction() {
  const toast = useToast();

  const [tab, setTab] = useState("production");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [status, setStatus] = useState("DRAFT"); // DRAFT | SUBMITTED | LOCKED

  const todayDate = useMemo(() => new Date(), []);
  const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

  const dateLabel = useMemo(() => {
    return todayDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "2-digit",
    });
  }, [todayDate]);

  const [production, setProduction] = useState(emptyProduction);
  const [parameters, setParameters] = useState(emptyParameters);
  const [washGrain, setWashGrain] = useState(emptyWashGrain);

  function setProdField(key, v) {
    setProduction((p) => ({ ...p, [key]: v === "" ? 0 : Number(v) }));
  }
  function setParamField(key, v) {
    setParameters((p) => ({ ...p, [key]: v === "" ? 0 : Number(v) }));
  }
  function setWashField(key, v) {
    setWashGrain((p) => ({ ...p, [key]: v === "" ? 0 : Number(v) }));
  }

  //TODO:in the the production tab i want more columns named opening stock , before today production and after it Sales , and closing stock , make opending and closnig stock uneditable 

  const totalProduction = useMemo(() => {
    const a = Number(production.aaDirectWashToAlcohol || 0);
    const b = Number(production.aaFromRsToAlcohol || 0);
    return a + b;
  }, [production]);

  const isReadOnly = false;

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

  /* -------------------- LOAD TODAY SUBMISSION -------------------- */
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const submission = await getFormByDate(FORM_KEY, dateParam);

        if (!alive) return;

        const p = submission?.payload;

        if (p?.tab) setTab(p.tab);
        setProduction(p?.production || emptyProduction());
        setParameters(p?.parameters || emptyParameters());
        setWashGrain(p?.washGrain || emptyWashGrain());

        setStatus(submission?.status || "DRAFT");
      } catch (e) {
        if (!alive) return;
        toast.error("Failed to load", "Could not fetch saved data.", 2500);
        setTab("production");
        setProduction(emptyProduction());
        setParameters(emptyParameters());
        setWashGrain(emptyWashGrain());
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

  /* -------------------- AUTO SAVE DRAFT -------------------- */
  const debouncedSaveDraft = useDebouncedCallback(async (nextState) => {
    try {
      if (status !== "DRAFT") return;

      const body = {
        payload: {
          tab: nextState.tab,
          production: nextState.production,
          parameters: nextState.parameters,
          washGrain: nextState.washGrain,
          computed: { totalProduction: nextState.totalProduction },
          meta: { dateLabel },
        },
      };

      await saveDraft(FORM_KEY, dateParam, body);
    } catch {
      // silent
    }
  }, 700);

  useEffect(() => {
    if (loading) return;
    debouncedSaveDraft({
      tab,
      production,
      parameters,
      washGrain,
      totalProduction,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, production, parameters, washGrain, totalProduction, loading]);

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
          tab,
          production: { ...production, totalProduction },
          parameters,
          washGrain,
          meta: { dateLabel },
        },
      };

      const submission = await submitForm(FORM_KEY, dateParam, body);
      setStatus(submission?.status || "SUBMITTED");

      toast.success(
        "Process details submitted successfully!",
        "Data has been saved to history and cannot be edited.",
        3200
      );
    } catch {
      toast.error("Submission failed!", "Please try again.", 3500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="text-indigo-600">
                <ChartIcon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                Process Details - Production (KL)
              </h2>
            </div>

            <div className="text-sm text-slate-500">
              {dateLabel}{" "}
              <span className="ml-2 rounded-lg border border-slate-200 px-2 py-1 text-xs">
                {status}
              </span>
            </div>
          </div>

          <div className="px-6 pb-2">
            <div className="rounded-2xl bg-slate-100 p-1 flex items-center">
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={[
                      "flex-1 h-9 rounded-2xl text-sm font-medium transition-colors",
                      active
                        ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                        : "text-slate-700 hover:bg-white/70",
                    ].join(" ")}
                    disabled={loading}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-6 pb-2">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading...
              </div>
            ) : null}

            {!loading && tab === "production" ? (
              <div className="overflow-x-auto">
                <table className="min-w-[980px] w-full border-separate border-spacing-y-1">
                  <thead>
                    <tr className="text-left text-sm text-slate-600">
                      <th className="px-2 py-2 w-[55%]">Process Details</th>
                      <th className="px-2 py-2 w-[10%] text-center">Unit</th>
                      <th className="px-2 py-2 w-[35%] text-center">
                        Today Quantity
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {PRODUCTION_ROWS.map((r) => {
                      if (r.isTotal) {
                        return (
                          <tr key={r.key}>
                            <td className="px-2 py-2 bg-emerald-50 border-t border-emerald-100 text-sm font-semibold text-slate-900">
                              {r.label}
                            </td>
                            <td className="px-2 py-2 bg-emerald-50 border-t border-emerald-100 text-center text-sm text-slate-900">
                              {r.unit}
                            </td>
                            <td className="px-2 py-2 bg-emerald-50 border-t border-emerald-100">
                              <div className="h-10 rounded-xl bg-emerald-50 border border-transparent grid place-items-center text-lg font-semibold text-emerald-700">
                                {Number(totalProduction).toFixed(3)}
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={r.key} className="border-t border-slate-200">
                          <td className="px-2">
                            <div className="text-sm font-medium text-slate-800">
                              {r.label}
                            </div>
                          </td>

                          <td className="px-2">
                            <div className="h-10 grid place-items-center text-sm text-slate-800">
                              {r.unit}
                            </div>
                          </td>

                          <td className="px-2">
                            <PositiveIntInput
                              value={production[r.key]}
                              onChange={(v) => !isReadOnly && setProdField(r.key, v)}
                              min={0}
                              disabled={isReadOnly}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}

            {!loading && tab === "parameters" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                {PARAM_FIELDS.map((f) => (
                  <div key={f.key} className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      {f.label}
                    </label>
                    <PositiveIntInput
                      value={parameters[f.key]}
                      onChange={(v) => !isReadOnly && setParamField(f.key, v)}
                      min={0}
                      className="text-left px-4"
                      disabled={isReadOnly}
                    />
                  </div>
                ))}
                <div className="hidden md:block" />
              </div>
            ) : null}

            {!loading && tab === "wash_grain" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                {WASH_GRAIN_FIELDS.map((f) => (
                  <div key={f.key} className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      {f.label}
                    </label>
                    <PositiveIntInput
                      value={washGrain[f.key]}
                      onChange={(v) => !isReadOnly && setWashField(f.key, v)}
                      min={0}
                      className="text-left px-4"
                      disabled={isReadOnly}
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="border-t border-slate-200" />

          <div className="px-6 py-2 flex items-center justify-between gap-3">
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
              disabled={loading}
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
        title="Process Details - Submission History"
        subtitle="Pick a date to view submission + history"
        date={historyDate}
        onDateChange={handleHistoryDateChange}
        loading={historyLoading}
        items={historyItems}
        sections={historySections}
      />

      <ConfirmModal
        open={confirmOpen}
        title="Submit process details?"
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