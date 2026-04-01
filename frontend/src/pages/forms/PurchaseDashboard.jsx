

// import React, { useEffect, useMemo, useState } from "react";
// import { Trash2 } from "lucide-react";
// import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
// import HistoryModal from "../../components/history/HistoricalModal";
// import ConfirmModal from "../../components/modals/SubmitWarning";
// import { useToast } from "../../components/toast/ToastProvider";
// import { getFormByDate, submitForm } from "../../../axios/formApi";

// const FORM_KEY = "materials-orders";

// function formatDateYYYYMMDD(d) {
//   const y = d.getFullYear();
//   const m = String(d.getMonth() + 1).padStart(2, "0");
//   const day = String(d.getDate()).padStart(2, "0");
//   return `${y}-${m}-${day}`;
// }

// function PlusIcon(props) {
//   return (
//     <svg viewBox="0 0 24 24" fill="none" {...props}>
//       <path
//         d="M12 5v14M5 12h14"
//         stroke="currentColor"
//         strokeWidth="2"
//         strokeLinecap="round"
//       />
//     </svg>
//   );
// }

// const EMPTY_ORDER = () => ({
//   id: crypto?.randomUUID?.() ?? String(Date.now() + Math.random()),
//   vendor: "",
//   ordered: 0,
//   lifted: 0,
// });

// export default function PurchaseDashboard() {
//   const toast = useToast();

//   const [historyOpen, setHistoryOpen] = useState(false);
//   const [confirmOpen, setConfirmOpen] = useState(false);
//   const [loading, setLoading] = useState(true);

//   const todayDate = useMemo(() => new Date(), []);
//   const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

//   const dateLabel = useMemo(() => {
//     return todayDate.toLocaleDateString(undefined, {
//       year: "numeric",
//       month: "long",
//       day: "2-digit",
//     });
//   }, [todayDate]);

//   const [historyItems, setHistoryItems] = useState([]);

//   // Qty received inputs
//   const [qty, setQty] = useState({
//     maize: 0,
//     coal: 0,
//     riceHusk: 0,
//     riceFci: 0,
//   });

//   // Orders table rows
//   const [orders, setOrders] = useState([EMPTY_ORDER(), EMPTY_ORDER()]);

//   useEffect(() => {
//     let alive = true;

//     async function load() {
//       try {
//         setLoading(true);
//         const submission = await getFormByDate(FORM_KEY, dateParam);

//         if (!alive) return;

//         const p = submission?.payload;

//         if (p?.qtyReceived) {
//           setQty({
//             maize: Number(p.qtyReceived.maize || 0),
//             coal: Number(p.qtyReceived.coal || 0),
//             riceHusk: Number(p.qtyReceived.riceHusk || 0),
//             riceFci: Number(p.qtyReceived.riceFci || 0),
//           });
//         }

//         if (Array.isArray(p?.ordersInHand)) {
//           const mapped = p.ordersInHand.map((r) => ({
//             id: crypto?.randomUUID?.() ?? String(Date.now() + Math.random()),
//             vendor: r.vendor ?? "",
//             ordered: Number(r.ordered || 0),
//             lifted: Number(r.lifted || 0),
//           }));
//           setOrders(mapped.length ? mapped : [EMPTY_ORDER()]);
//         }
//       } catch (e) {
//         toast.error("Failed to load", "Could not fetch saved data.", 2500);
//       } finally {
//         if (alive) setLoading(false);
//       }
//     }

//     load();
//     return () => {
//       alive = false;
//     };
//   }, [dateParam, toast]);

//   function addOrderRow() {
//     setOrders((prev) => [...prev, EMPTY_ORDER()]);
//   }

//   function removeOrderRow(id) {
//     setOrders((prev) => prev.filter((r) => r.id !== id));
//   }

//   function updateOrder(id, patch) {
//     setOrders((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
//   }

//   function balanceForRow(r) {
//     const ordered = Number(r.ordered || 0);
//     const lifted = Number(r.lifted || 0);
//     return ordered - lifted;
//   }

//   async function openHistory() {
//     setHistoryOpen(true);
//     try {
//       const events = await getFormHistory(FORM_KEY, dateParam);
//       // You can transform this to whatever your HistoryModal expects.
//       // For now, pass raw events; many modals render type/message/createdAt.
//       setHistoryItems(events);
//     } catch (e) {
//       toast.error("Failed to load history", "Could not fetch form history.", 2500);
//     }
//   }

//   async function handleSubmit() {
//     setConfirmOpen(false);

//     try {
//       const payload = {
//         qtyReceived: {
//           maize: Number(qty.maize || 0),
//           coal: Number(qty.coal || 0),
//           riceHusk: Number(qty.riceHusk || 0),
//           riceFci: Number(qty.riceFci || 0),
//         },
//         ordersInHand: orders.map((r) => ({
//           vendor: r.vendor,
//           ordered: Number(r.ordered || 0),
//           lifted: Number(r.lifted || 0),
//           balance: balanceForRow(r),
//         })),
//         meta: { dateLabel },
//       };

//       await submitForm(FORM_KEY, dateParam, { payload });

//       toast.success(
//         "Data submitted successfully!",
//         "Data has been saved to history and cannot be edited.",
//         3200
//       );
//     } catch (e) {
//       toast.error("Submission failed!", "Please try again.", 3500);
//     }
//   }

//   return (
//     <div className="min-h-screen bg-slate-50">
//       <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
//         <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
//           {/* Qty Received */}
//           <div className="px-6 pt-5 pb-4">
//             <div className="flex items-center justify-between">
//               <h2 className="text-base font-semibold text-slate-900">
//                 Qty Received (MT)
//               </h2>
//               <div className="text-sm text-slate-500">{dateLabel}</div>
//             </div>

//             {loading ? (
//               <div className="py-10 text-center text-sm text-slate-500">
//                 Loading...
//               </div>
//             ) : (
//               <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
//                 <div className="space-y-2">
//                   <label className="text-sm font-medium text-slate-700">Maize</label>
//                   <PositiveIntInput
//                     value={qty.maize}
//                     onChange={(v) =>
//                       setQty((p) => ({ ...p, maize: v === "" ? 0 : Number(v) }))
//                     }
//                     min={0}
//                     className="text-left px-4"
//                   />
//                 </div>

//                 <div className="space-y-2">
//                   <label className="text-sm font-medium text-slate-700">Coal</label>
//                   <PositiveIntInput
//                     value={qty.coal}
//                     onChange={(v) =>
//                       setQty((p) => ({ ...p, coal: v === "" ? 0 : Number(v) }))
//                     }
//                     min={0}
//                     className="text-left px-4"
//                   />
//                 </div>

//                 <div className="space-y-2">
//                   <label className="text-sm font-medium text-slate-700">Rice Husk</label>
//                   <PositiveIntInput
//                     value={qty.riceHusk}
//                     onChange={(v) =>
//                       setQty((p) => ({ ...p, riceHusk: v === "" ? 0 : Number(v) }))
//                     }
//                     min={0}
//                     className="text-left px-4"
//                   />
//                 </div>

//                 <div className="space-y-2">
//                   <label className="text-sm font-medium text-slate-700">Rice FCI</label>
//                   <PositiveIntInput
//                     value={qty.riceFci}
//                     onChange={(v) =>
//                       setQty((p) => ({ ...p, riceFci: v === "" ? 0 : Number(v) }))
//                     }
//                     min={0}
//                     className="text-left px-4"
//                   />
//                 </div>
//               </div>
//             )}
//           </div>

//           <div className="border-t border-slate-200" />

//           {/* Orders in Hand */}
//           <div className="px-6 py-5">
//             <div className="flex items-center justify-between gap-3">
//               <h3 className="text-base font-semibold text-slate-900">
//                 Orders in Hand (In MT)
//               </h3>

//               <button
//                 type="button"
//                 onClick={addOrderRow}
//                 className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
//                 disabled={loading}
//               >
//                 <PlusIcon className="h-4 w-4" />
//                 Add Order
//               </button>
//             </div>

//             <div className="mt-4 overflow-x-auto">
//               <table className="min-w-[900px] w-full border-separate border-spacing-y-2">
//                 <thead>
//                   <tr className="text-left text-sm text-slate-600">
//                     <th className="px-2 w-[40%]">Vendor</th>
//                     <th className="px-2 w-[18%] text-center">Ordered</th>
//                     <th className="px-2 w-[18%] text-center">Lifted</th>
//                     <th className="px-2 w-[16%] text-center">Balance</th>
//                     <th className="px-2 w-[8%] text-center" />
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {orders.map((r) => {
//                     const bal = balanceForRow(r);
//                     const balText = bal.toFixed(2);
//                     const balClass = bal < 0 ? "text-red-600" : "text-slate-900";

//                     return (
//                       <tr key={r.id} className="border-t border-slate-200">
//                         <td className="px-2 py-2">
//                           <input
//                             type="text"
//                             value={r.vendor}
//                             onChange={(e) => updateOrder(r.id, { vendor: e.target.value })}
//                             placeholder="Vendor name"
//                             className="w-full h-10 rounded-xl bg-slate-100 border border-slate-200 px-4 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-300"
//                             disabled={loading}
//                           />
//                         </td>

//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={r.ordered}
//                             onChange={(v) =>
//                               updateOrder(r.id, { ordered: v === "" ? 0 : Number(v) })
//                             }
//                             min={0}
//                           />
//                         </td>

//                         <td className="px-2 py-2">
//                           <PositiveIntInput
//                             value={r.lifted}
//                             onChange={(v) =>
//                               updateOrder(r.id, { lifted: v === "" ? 0 : Number(v) })
//                             }
//                             min={0}
//                           />
//                         </td>

//                         <td className="px-2 py-2">
//                           <div
//                             className={[
//                               "h-10 rounded-xl bg-white border border-transparent",
//                               "grid place-items-center text-sm font-semibold",
//                               balClass,
//                             ].join(" ")}
//                           >
//                             {balText}
//                           </div>
//                         </td>

//                         <td className="px-2 py-2 text-center">
//                           <button
//                             type="button"
//                             onClick={() => removeOrderRow(r.id)}
//                             className="inline-flex items-center justify-center h-10 w-10 rounded-xl hover:bg-red-50 text-red-500 transition-colors"
//                             aria-label="Remove row"
//                             disabled={loading}
//                           >
//                             <Trash2 className="h-5 w-5" />
//                           </button>
//                         </td>
//                       </tr>
//                     );
//                   })}

//                   {orders.length === 0 ? (
//                     <tr>
//                       <td
//                         colSpan={5}
//                         className="px-2 py-10 text-center text-sm text-slate-500"
//                       >
//                         No orders added.
//                       </td>
//                     </tr>
//                   ) : null}
//                 </tbody>
//               </table>
//             </div>
//           </div>

//           <div className="border-t border-slate-200" />

//           {/* Footer actions */}
//           <div className="px-6 py-4 flex items-center justify-between gap-3">
//             <button
//               type="button"
//               onClick={openHistory}
//               className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
//               disabled={loading}
//             >
//               View History
//             </button>

//             <button
//               type="button"
//               onClick={() => setConfirmOpen(true)}
//               className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-900"
//               disabled={loading}
//             >
//               Submit Data
//             </button>
//           </div>
//         </div>
//       </main>

//       <HistoryModal
//         open={historyOpen}
//         onClose={() => setHistoryOpen(false)}
//         title="Submission History"
//         subtitle="View all previous data submissions for this form"
//         items={historyItems}
//       />

//       <ConfirmModal
//         open={confirmOpen}
//         title="Submit data?"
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

import React, { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import PositiveIntInput from "../../components/Inputs/PositiveIntInput";
import HistoryModal from "../../components/history/HistoricalModal";
import ConfirmModal from "../../components/modals/SubmitWarning";
import { useToast } from "../../components/toast/ToastProvider";
import { getFormByDate, submitForm, getSubmissionHistory } from "../../../axios/formApi";

import { mapEventsToItems } from "../../utils/history";
import { buildSectionsFromPayload } from "../../utils/history";

const FORM_KEY = "materials-orders";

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

function PlusIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const EMPTY_ORDER = () => ({
  id: crypto?.randomUUID?.() ?? String(Date.now() + Math.random()),
  vendor: "",
  ordered: 0,
  lifted: 0,
});

export default function PurchaseDashboard() {
  const toast = useToast();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const todayDate = useMemo(() => new Date(), []);
  const dateParam = useMemo(() => formatDateYYYYMMDD(todayDate), [todayDate]);

  const dateLabel = useMemo(() => {
    return todayDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "2-digit",
    });
  }, [todayDate]);

  // Qty received inputs
  const [qty, setQty] = useState({
    maize: 0,
    coal: 0,
    riceHusk: 0,
    riceFci: 0,
  });

  // Orders table rows
  const [orders, setOrders] = useState([EMPTY_ORDER(), EMPTY_ORDER()]);

  /* -------------------- HISTORY MODAL STATE -------------------- */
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

  /* -------------------- LOAD TODAY DATA -------------------- */
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const submission = await getFormByDate(FORM_KEY, dateParam);

        if (!alive) return;

        const p = submission?.payload;

        if (p?.qtyReceived) {
          setQty({
            maize: Number(p.qtyReceived.maize || 0),
            coal: Number(p.qtyReceived.coal || 0),
            riceHusk: Number(p.qtyReceived.riceHusk || 0),
            riceFci: Number(p.qtyReceived.riceFci || 0),
          });
        } else {
          setQty({ maize: 0, coal: 0, riceHusk: 0, riceFci: 0 });
        }

        if (Array.isArray(p?.ordersInHand)) {
          const mapped = p.ordersInHand.map((r) => ({
            id: crypto?.randomUUID?.() ?? String(Date.now() + Math.random()),
            vendor: r.vendor ?? "",
            ordered: Number(r.ordered || 0),
            lifted: Number(r.lifted || 0),
          }));
          setOrders(mapped.length ? mapped : [EMPTY_ORDER()]);
        } else {
          setOrders([EMPTY_ORDER(), EMPTY_ORDER()]);
        }
      } catch (e) {
        if (!alive) return;
        toast.error("Failed to load", "Could not fetch saved data.", 2500);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [dateParam, toast]);

  function addOrderRow() {
    setOrders((prev) => [...prev, EMPTY_ORDER()]);
  }

  function removeOrderRow(id) {
    setOrders((prev) => prev.filter((r) => r.id !== id));
  }

  function updateOrder(id, patch) {
    setOrders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  }

  function balanceForRow(r) {
    const ordered = Number(r.ordered || 0);
    const lifted = Number(r.lifted || 0);
    return ordered - lifted;
  }

  async function handleSubmit() {
    setConfirmOpen(false);

    try {
      const payload = {
        qtyReceived: {
          maize: Number(qty.maize || 0),
          coal: Number(qty.coal || 0),
          riceHusk: Number(qty.riceHusk || 0),
          riceFci: Number(qty.riceFci || 0),
        },
        ordersInHand: orders.map((r) => ({
          vendor: r.vendor,
          ordered: Number(r.ordered || 0),
          lifted: Number(r.lifted || 0),
          balance: balanceForRow(r),
        })),
        meta: { dateLabel },
      };

      await submitForm(FORM_KEY, dateParam, { payload });

      toast.success(
        "Data submitted successfully!",
        "Data has been saved to history and cannot be edited.",
        3200
      );
    } catch (e) {
      toast.error("Submission failed!", "Please try again.", 3500);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-2">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Qty Received */}
          <div className="px-6 pt-5 pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Qty Received (MT)
              </h2>
              <div className="text-sm text-slate-500">{dateLabel}</div>
            </div>

            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading...
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Maize
                  </label>
                  <PositiveIntInput
                    value={qty.maize}
                    onChange={(v) =>
                      setQty((p) => ({ ...p, maize: v === "" ? 0 : Number(v) }))
                    }
                    min={0}
                    className="text-left px-4"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Coal
                  </label>
                  <PositiveIntInput
                    value={qty.coal}
                    onChange={(v) =>
                      setQty((p) => ({ ...p, coal: v === "" ? 0 : Number(v) }))
                    }
                    min={0}
                    className="text-left px-4"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Rice Husk
                  </label>
                  <PositiveIntInput
                    value={qty.riceHusk}
                    onChange={(v) =>
                      setQty((p) => ({
                        ...p,
                        riceHusk: v === "" ? 0 : Number(v),
                      }))
                    }
                    min={0}
                    className="text-left px-4"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Rice FCI
                  </label>
                  <PositiveIntInput
                    value={qty.riceFci}
                    onChange={(v) =>
                      setQty((p) => ({
                        ...p,
                        riceFci: v === "" ? 0 : Number(v),
                      }))
                    }
                    min={0}
                    className="text-left px-4"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200" />

          {/* Orders in Hand */}
          <div className="px-6 py-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                Orders in Hand (In MT)
              </h3>

              <button
                type="button"
                onClick={addOrderRow}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                disabled={loading}
              >
                <PlusIcon className="h-4 w-4" />
                Add Order
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-[900px] w-full border-separate border-spacing-y-2">
                <thead>
                  <tr className="text-left text-sm text-slate-600">
                    <th className="px-2 w-[40%]">Vendor</th>
                    <th className="px-2 w-[18%] text-center">Ordered</th>
                    <th className="px-2 w-[18%] text-center">Lifted</th>
                    <th className="px-2 w-[16%] text-center">Balance</th>
                    <th className="px-2 w-[8%] text-center" />
                  </tr>
                </thead>

                <tbody>
                  {orders.map((r) => {
                    const bal = balanceForRow(r);
                    const balText = bal.toFixed(2);
                    const balClass = bal < 0 ? "text-red-600" : "text-slate-900";

                    return (
                      <tr key={r.id} className="border-t border-slate-200">
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={r.vendor}
                            onChange={(e) =>
                              updateOrder(r.id, { vendor: e.target.value })
                            }
                            placeholder="Vendor name"
                            className="w-full h-10 rounded-xl bg-slate-100 border border-slate-200 px-4 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-300"
                            disabled={loading}
                          />
                        </td>

                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={r.ordered}
                            onChange={(v) =>
                              updateOrder(r.id, {
                                ordered: v === "" ? 0 : Number(v),
                              })
                            }
                            min={0}
                          />
                        </td>

                        <td className="px-2 py-2">
                          <PositiveIntInput
                            value={r.lifted}
                            onChange={(v) =>
                              updateOrder(r.id, {
                                lifted: v === "" ? 0 : Number(v),
                              })
                            }
                            min={0}
                          />
                        </td>

                        <td className="px-2 py-2">
                          <div
                            className={[
                              "h-10 rounded-xl bg-white border border-transparent",
                              "grid place-items-center text-sm font-semibold",
                              balClass,
                            ].join(" ")}
                          >
                            {balText}
                          </div>
                        </td>

                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeOrderRow(r.id)}
                            className="inline-flex items-center justify-center h-10 w-10 rounded-xl hover:bg-red-50 text-red-500 transition-colors"
                            aria-label="Remove row"
                            disabled={loading}
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {orders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-2 py-10 text-center text-sm text-slate-500"
                      >
                        No orders added.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-t border-slate-200" />

          {/* Footer actions */}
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
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-900"
              disabled={loading}
            >
              Submit Data
            </button>
          </div>
        </div>
      </main>

      <HistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Materials + Orders - Submission History"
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