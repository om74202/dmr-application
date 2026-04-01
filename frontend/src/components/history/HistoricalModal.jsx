
// import React, { useEffect, useMemo, useState } from "react";
// import { DatePicker } from "antd";
// import dayjs from "dayjs";

// function CalendarIcon(props) {
//   return (
//     <svg viewBox="0 0 24 24" fill="none" {...props}>
//       <path
//         d="M8 2v3M16 2v3M3.5 9h17M6 5h12a2.5 2.5 0 0 1 2.5 2.5v12A2.5 2.5 0 0 1 18 22H6a2.5 2.5 0 0 1-2.5-2.5v-12A2.5 2.5 0 0 1 6 5Z"
//         stroke="currentColor"
//         strokeWidth="1.8"
//         strokeLinecap="round"
//       />
//     </svg>
//   );
// }

// function SectionsTable({ section }) {
//   const cols = section?.columns || [];
//   const rows = section?.rows || [];
//   if (!cols.length) return null;

//   return (
//     <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
//       <div className="px-3 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50/40">
//         {section?.title || "Section"}
//       </div>

//       <div className="p-3 overflow-auto">
//         <table className="w-full text-sm border-separate border-spacing-y-0">
//           <thead>
//             <tr className="text-left text-xs text-slate-600">
//               {cols.map((c) => (
//                 <th key={c} className="px-2 py-2 border-b border-slate-200">
//                   {c}
//                 </th>
//               ))}
//             </tr>
//           </thead>

//           <tbody>
//             {rows.map((r, rIdx) => (
//               <tr key={rIdx}>
//                 {cols.map((_, cIdx) => (
//                   <td key={cIdx} className="px-2 py-2 border-b border-slate-200">
//                     {String(r?.[cIdx] ?? "")}
//                   </td>
//                 ))}
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }

// function SingleFormBlock({ form, openKey, setOpenKey, loading }) {
//   const isOpen = openKey === form.key;

//   return (
//     <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
//       <button
//         type="button"
//         onClick={() => setOpenKey(isOpen ? null : form.key)}
//         className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50"
//       >
//         <div className="min-w-0">
//           <div className="text-sm font-semibold text-slate-900 truncate">
//             {form.title}
//           </div>
//           <div className="text-xs text-slate-500">
//             {form.status ? `Status: ${form.status}` : "—"}
//             {form.submittedBy ? ` • Submitted by ${form.submittedBy}` : ""}
//           </div>
//         </div>

//         <div className="text-slate-500 text-sm">{isOpen ? "▲" : "▼"}</div>
//       </button>

//       {isOpen ? (
//         <div className="px-4 pb-4 space-y-4">
//           {/* Submitted Data */}
//           <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
//             <div className="text-sm font-semibold text-slate-900">Submitted Data</div>

//             {loading ? (
//               <div className="mt-2 text-sm text-slate-500">Loading...</div>
//             ) : !form.sections || form.sections.length === 0 ? (
//               <div className="mt-2 text-sm text-slate-500">No submission for this date.</div>
//             ) : (
//               <div className="mt-3 space-y-3">
//                 {form.sections.map((sec, idx) => (
//                   <SectionsTable key={idx} section={sec} />
//                 ))}
//               </div>
//             )}
//           </div>

//           {/* Events */}
//           <div className="rounded-xl border border-slate-200 p-4">
//             <div className="text-sm font-semibold text-slate-900">History</div>

//             {loading ? (
//               <div className="mt-2 text-sm text-slate-500">Loading...</div>
//             ) : !form.items || form.items.length === 0 ? (
//               <div className="mt-2 text-sm text-slate-500">No events for this date.</div>
//             ) : (
//               <div className="mt-3 space-y-3">
//                 {form.items.map((it, idx) => (
//                   <div key={idx} className="rounded-xl border border-slate-200 p-4 bg-white">
//                     <div className="text-sm font-medium text-slate-900">{it.title}</div>
//                     <div className="mt-1 text-sm text-slate-600">{it.description}</div>
//                     <div className="mt-2 text-xs text-slate-500">{it.time}</div>
//                   </div>
//                 ))}
//               </div>
//             )}
//           </div>
//         </div>
//       ) : null}
//     </div>
//   );
// }

// /**
//  * HistoryModal supports BOTH:
//  * 1) single-form mode (pass `sections` + `items`)
//  * 2) multi-form mode (pass `forms`)
//  */
// export default function HistoryModal({
//   open,
//   title,
//   subtitle,

//   // single-form props (optional)
//   items = [],
//   sections = [],

//   // multi-form props (optional)
//   forms = null, // [{ key, title, status, submittedBy, sections, items }]

//   // controlled date
//   date,
//   onDateChange,

//   loading = false,
//   onClose,
// }) {
//   // ✅ hooks always run
//   const pickerValue = useMemo(() => (date ? dayjs(date) : null), [date]);
//   const [openKey, setOpenKey] = useState(null);

//   useEffect(() => {
//     if (!open) return;
//     function onKeyDown(e) {
//       if (e.key === "Escape") onClose?.();
//     }
//     window.addEventListener("keydown", onKeyDown);
//     return () => window.removeEventListener("keydown", onKeyDown);
//   }, [open, onClose]);

//   // when modal opens or forms change, auto-open first block
//   useEffect(() => {
//     if (!open) return;
//     if (Array.isArray(forms) && forms.length) {
//       setOpenKey((prev) => prev ?? forms[0].key);
//     } else {
//       setOpenKey(null);
//     }
//   }, [open, forms]);

//   if (!open) return null;

//   const isMulti = Array.isArray(forms);

//   return (
//     <div className="fixed inset-0 z-50">
//       <button
//         type="button"
//         aria-label="Close"
//         className="absolute inset-0 bg-black/40"
//         onClick={onClose}
//       />

//       <div className="relative h-full w-full flex items-center justify-center p-4">
//         <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
//           {/* Header */}
//           <div className="px-6 py-4 border-b border-slate-200">
//             <div className="flex items-start justify-between gap-3">
//               <div className="flex items-start gap-3">
//                 <div className="mt-0.5 text-blue-600">
//                   <CalendarIcon className="h-5 w-5" />
//                 </div>
//                 <div>
//                   <h2 className="text-base sm:text-lg font-semibold text-slate-900">{title}</h2>
//                   {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
//                 </div>
//               </div>

//               <button
//                 type="button"
//                 onClick={onClose}
//                 className="h-8 w-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors flex items-center justify-center"
//                 aria-label="Close"
//               >
//                 ✕
//               </button>
//             </div>

//             {/* DatePicker */}
//             <div className="mt-4 flex items-center gap-3">
//               <div className="text-sm font-medium text-slate-700">Select date:</div>
//               <DatePicker
//                 value={pickerValue}
//                 onChange={(d) => {
//                   if (!d) return;
//                   onDateChange?.(d.toDate());
//                 }}
//                 allowClear={false}
//                 disabled={loading}
//                 format="YYYY-MM-DD"
//               />
//               {loading ? <div className="text-sm text-slate-500">Loading...</div> : null}
//             </div>
//           </div>

//           {/* Body (scrollable) */}
//           <div className="px-6 py-5 max-h-[75vh] overflow-y-auto space-y-4">
//             {isMulti ? (
//               <>
//                 {forms.length === 0 ? (
//                   <div className="py-10 text-center text-sm text-slate-500">
//                     No forms found for this date.
//                   </div>
//                 ) : (
//                   <div className="space-y-3">
//                     {forms.map((f) => (
//                       <SingleFormBlock
//                         key={f.key}
//                         form={f}
//                         openKey={openKey}
//                         setOpenKey={setOpenKey}
//                         loading={loading}
//                       />
//                     ))}
//                   </div>
//                 )}
//               </>
//             ) : (
//               <>
//                 {/* Single form fallback */}
//                 <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
//                   <div className="text-sm font-semibold text-slate-900">Submitted Data</div>

//                   {loading ? (
//                     <div className="mt-2 text-sm text-slate-500">Loading...</div>
//                   ) : !sections || sections.length === 0 ? (
//                     <div className="mt-2 text-sm text-slate-500">No submission for this date.</div>
//                   ) : (
//                     <div className="mt-3 space-y-3">
//                       {sections.map((sec, idx) => (
//                         <SectionsTable key={idx} section={sec} />
//                       ))}
//                     </div>
//                   )}
//                 </div>

//                 <div className="rounded-xl border border-slate-200 p-4">
//                   <div className="text-sm font-semibold text-slate-900">History</div>

//                   {loading ? (
//                     <div className="mt-2 text-sm text-slate-500">Loading...</div>
//                   ) : items.length === 0 ? (
//                     <div className="mt-2 text-sm text-slate-500">No history available.</div>
//                   ) : (
//                     <div className="mt-3 space-y-3">
//                       {items.map((it, idx) => (
//                         <div key={idx} className="rounded-xl border border-slate-200 p-4 bg-white">
//                           <div className="text-sm font-medium text-slate-900">{it.title}</div>
//                           <div className="mt-1 text-sm text-slate-600">{it.description}</div>
//                           <div className="mt-2 text-xs text-slate-500">{it.time}</div>
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               </>
//             )}
//           </div>

//           <div className="h-3" />
//         </div>
//       </div>
//     </div>
//   );
// }
import React, { useEffect, useMemo, useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";

/** ---------------- icons ---------------- */
function CalendarIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M8 2v3M16 2v3M3.5 9h17M6 5h12a2.5 2.5 0 0 1 2.5 2.5v12A2.5 2.5 0 0 1 18 22H6a2.5 2.5 0 0 1-2.5-2.5v-12A2.5 2.5 0 0 1 6 5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M9 12.5l2 2 4-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

function PendingIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M12 7v6l4 2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** ---------------- helpers ---------------- */
function fmtLongDate(d) {
  try {
    return d.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function getDeptLabelFromForm(form) {
  // form.title is like "HR (hr-attendance)" in our earlier code
  const t = String(form?.title || "").trim();
  if (!t) return String(form?.key || "").toUpperCase();
  const beforeParen = t.split("(")[0].trim();
  if (beforeParen) return beforeParen;
  return t;
}

function isCompleteForm(form) {
  // if submission exists & has sections
  if (!form) return false;
  if (form.status && String(form.status).toUpperCase() === "NO_SUBMISSION") return false;
  return Array.isArray(form.sections) && form.sections.length > 0;
}

/** ---------------- table preview ---------------- */
function SectionsTable({ section }) {
  const cols = section?.columns || [];
  const rows = section?.rows || [];
  if (!cols.length) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-3 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50/40">
        {section?.title || "Section"}
      </div>

      <div className="p-3 overflow-auto">
        <table className="w-full text-sm border-separate border-spacing-y-0">
          <thead>
            <tr className="text-left text-xs text-slate-600">
              {cols.map((c) => (
                <th key={c} className="px-2 py-2 border-b border-slate-200">
                  {c}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((r, rIdx) => (
              <tr key={rIdx}>
                {cols.map((_, cIdx) => (
                  <td key={cIdx} className="px-2 py-2 border-b border-slate-200">
                    {String(r?.[cIdx] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EventsList({ items, loading }) {
  if (loading) return <div className="mt-2 text-sm text-slate-500">Loading...</div>;
  if (!items || items.length === 0) {
    return <div className="mt-2 text-sm text-slate-500">No events for this date.</div>;
  }

  return (
    <div className="mt-3 space-y-3">
      {items.map((it, idx) => (
        <div key={idx} className="rounded-xl border border-slate-200 p-4 bg-white">
          <div className="text-sm font-medium text-slate-900">{it.title}</div>
          <div className="mt-1 text-sm text-slate-600">{it.description}</div>
          <div className="mt-2 text-xs text-slate-500">{it.time}</div>
        </div>
      ))}
    </div>
  );
}

/**
 * ✅ HistoryModal supports BOTH:
 * 1) single-form mode: pass `sections` + `items`
 * 2) management mode: pass `forms` array
 *
 * MANAGEMENT MODE UI:
 * - First view: screenshot-style "Historical Reports" card with dept icons
 * - Second view: tabs for departments, showing formatted sections + events
 */
export default function HistoryModal({
  open,
  title,
  subtitle,

  // single-form mode
  items = [],
  sections = [],

  // management mode
  forms = null, // [{ key, title, status, submittedBy, sections, items }]

  // controlled date
  date,
  onDateChange,

  loading = false,
  onClose,
}) {
  // hooks always run
  const pickerValue = useMemo(() => (date ? dayjs(date) : null), [date]);

  const isManagement = Array.isArray(forms);

  // view: "list" shows screenshot card, "detail" shows tabs + data
  const [view, setView] = useState("list");

  // which dept tab in detail view
  const [activeKey, setActiveKey] = useState(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Reset on open
  useEffect(() => {
    if (!open) return;
    setView("list");
  }, [open]);

  // When forms change, set default active tab
  useEffect(() => {
    if (!open) return;
    if (!isManagement) return;
    if (Array.isArray(forms) && forms.length) {
      setActiveKey((prev) => prev ?? forms[0].key);
    } else {
      setActiveKey(null);
    }
  }, [open, isManagement, forms]);

  if (!open) return null;

  const longDate = date ? fmtLongDate(date) : "";

  const selectedForm =
    isManagement && forms && activeKey
      ? forms.find((f) => f.key === activeKey) || null
      : null;

  const totalReports = isManagement ? (date ? 1 : 0) : 0; // screenshot shows 1 report for selected date

  return (
    <div className="fixed inset-0 z-50">
      {/* overlay */}
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      <div className="relative h-full w-full flex items-center justify-center p-4">
        <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          {/* header */}
          <div className="px-6 py-4 border-b border-slate-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-blue-600">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                    {title}
                  </h2>
                  {subtitle ? (
                    <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors flex items-center justify-center"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* date picker */}
            <div className="mt-4 flex items-center gap-3">
              <div className="text-sm font-medium text-slate-700">
                Select date:
              </div>

              <DatePicker
                value={pickerValue}
                onChange={(d) => {
                  if (!d) return;
                  onDateChange?.(d.toDate());
                }}
                allowClear={false}
                disabled={loading}
                format="YYYY-MM-DD"
              />

              {loading ? (
                <div className="text-sm text-slate-500">Loading...</div>
              ) : null}

              {/* back button only in management detail view */}
              {isManagement && view === "detail" ? (
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="ml-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  ← Back
                </button>
              ) : null}
            </div>
          </div>

          {/* body scroll */}
          <div className="px-6 py-5 max-h-[75vh] overflow-y-auto">
            {/* ---------------- MANAGEMENT MODE ---------------- */}
            {isManagement ? (
              <>
                {view === "list" ? (
                  <>
                    <div className="text-sm text-slate-500 mb-4">
                      {totalReports} historical report available
                    </div>

                    {/* screenshot-style big card */}
                    <button
                      type="button"
                      onClick={() => setView("detail")}
                      className="w-full text-left rounded-2xl border border-slate-200 bg-white shadow-sm hover:bg-slate-50 transition-colors p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="text-blue-600 mt-1">
                            <CalendarIcon className="h-5 w-5" />
                          </div>

                          <div>
                            <div className="text-lg font-semibold text-slate-900">
                              {longDate || "—"}
                            </div>
                            <div className="mt-1 text-sm text-slate-500">
                              Click to view complete report
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* dept icons row */}
                      <div className="mt-5 flex flex-wrap items-center gap-6">
                        {(forms || []).map((f) => {
                          const ok = isCompleteForm(f);
                          const deptLabel = getDeptLabelFromForm(f);
                          return (
                            <div key={f.key} className="flex flex-col items-center gap-1">
                              <div
                                className={[
                                  "h-6 w-6",
                                  ok ? "text-emerald-600" : "text-slate-400",
                                ].join(" ")}
                              >
                                {ok ? (
                                  <CheckIcon className="h-6 w-6" />
                                ) : (
                                  <PendingIcon className="h-6 w-6" />
                                )}
                              </div>
                              <div className="text-xs text-slate-600">{deptLabel}</div>
                            </div>
                          );
                        })}
                      </div>
                    </button>
                  </>
                ) : (
                  <>
                    {/* DETAIL VIEW (tabs like management UI) */}
                    <div className="rounded-2xl bg-slate-100 p-1 flex items-center gap-2 overflow-x-auto">
                      {(forms || []).map((f) => {
                        const active = f.key === activeKey;
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => setActiveKey(f.key)}
                            className={[
                              "shrink-0 h-10 rounded-2xl px-4 flex items-center gap-2 transition-colors border",
                              active
                                ? "bg-white text-slate-900 shadow-sm border-slate-200"
                                : "bg-transparent text-slate-700 border-transparent hover:bg-white/70 hover:border-slate-200",
                            ].join(" ")}
                            title={f.status || ""}
                          >
                            <span className="text-sm font-medium whitespace-nowrap">
                              {getDeptLabelFromForm(f)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 space-y-5">
                      {/* Submitted data */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-semibold text-slate-900">
                            Submitted Data
                          </div>
                          <div className="text-xs text-slate-500">
                            {selectedForm?.status || "—"}
                            {selectedForm?.submittedBy
                              ? ` • Submitted by ${selectedForm.submittedBy}`
                              : ""}
                          </div>
                        </div>

                        {loading ? (
                          <div className="mt-2 text-sm text-slate-500">Loading...</div>
                        ) : !selectedForm?.sections || selectedForm.sections.length === 0 ? (
                          <div className="mt-2 text-sm text-slate-500">
                            No submission for this date.
                          </div>
                        ) : (
                          <div className="mt-3 space-y-3">
                            {selectedForm.sections.map((sec, idx) => (
                              <SectionsTable key={idx} section={sec} />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Events */}
                      <div className="rounded-xl border border-slate-200 p-4 bg-white">
                        <div className="text-sm font-semibold text-slate-900">
                          History
                        </div>
                        <EventsList items={selectedForm?.items || []} loading={loading} />
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : (
              /* ---------------- SINGLE FORM MODE ---------------- */
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-sm font-semibold text-slate-900">
                    Submitted Data
                  </div>

                  {loading ? (
                    <div className="mt-2 text-sm text-slate-500">Loading...</div>
                  ) : !sections || sections.length === 0 ? (
                    <div className="mt-2 text-sm text-slate-500">
                      No submission for this date.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {sections.map((sec, idx) => (
                        <SectionsTable key={idx} section={sec} />
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-4 bg-white">
                  <div className="text-sm font-semibold text-slate-900">
                    History
                  </div>
                  <EventsList items={items} loading={loading} />
                </div>
              </div>
            )}
          </div>

          <div className="h-3" />
        </div>
      </div>
    </div>
  );
}