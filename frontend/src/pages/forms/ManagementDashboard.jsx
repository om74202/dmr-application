import React, { useEffect, useMemo, useState } from "react";
import { useToast } from "../../components/toast/ToastProvider";
import HistoryModal from "../../components/history/HistoricalModal";
import ConfirmModal from "../../components/modals/SubmitWarning";
import StockConfigModal from "../../components/modals/StockConfig";

import {
  downloadDailyReport,
  getFormByDate,
  getManagementOverview,
  getStockConfigByDate,
  getSubmissionHistory,
  managerUpdateSubmission,
  upsertStockConfig,
} from "../../../axios/formApi";

import {
  Users,
  ShoppingCart,
  Package,
  Calculator,
  Zap,
  Factory,
  Waves,
  Database,
  UserPlus,
} from "lucide-react";
import { buildSectionsFromPayload } from "../../utils/history";
import UsersModal from "../../components/modals/userModal";

function formatDateYYYYMMDD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function tintStyles(tint) {
  switch (tint) {
    case "blue":
      return {
        card: "border-blue-200 bg-blue-50/30",
        iconWrap: "bg-blue-100 text-blue-600 border-blue-200",
        inner: "bg-blue-50 border-blue-200",
      };
    case "green":
      return {
        card: "border-emerald-200 bg-emerald-50/30",
        iconWrap: "bg-emerald-100 text-emerald-600 border-emerald-200",
        inner: "bg-emerald-50 border-emerald-200",
      };
    case "purple":
      return {
        card: "border-purple-200 bg-purple-50/30",
        iconWrap: "bg-purple-100 text-purple-600 border-purple-200",
        inner: "bg-purple-50 border-purple-200",
      };
    case "orange":
      return {
        card: "border-orange-200 bg-orange-50/30",
        iconWrap: "bg-orange-100 text-orange-600 border-orange-200",
        inner: "bg-orange-50 border-orange-200",
      };
    case "yellow":
      return {
        card: "border-amber-200 bg-amber-50/30",
        iconWrap: "bg-amber-100 text-amber-700 border-amber-200",
        inner: "bg-amber-50 border-amber-200",
      };
    case "red":
      return {
        card: "border-rose-200 bg-rose-50/30",
        iconWrap: "bg-rose-100 text-rose-600 border-rose-200",
        inner: "bg-rose-50 border-rose-200",
      };
    case "indigo":
    default:
      return {
        card: "border-indigo-200 bg-indigo-50/30",
        iconWrap: "bg-indigo-100 text-indigo-600 border-indigo-200",
        inner: "bg-indigo-50 border-indigo-200",
      };
  }
}

/**
 * Seed.js template keys:
 * hr-attendance, omc-supply, materials-orders, finished-goods,
 * electricity-consumption, steam-power-biogas, process-details
 */
const DEPTS = [
  { key: "hr", name: "HR", subtitle: "Department", tint: "blue", Icon: Users, formKey: "hr-attendance" },
  { key: "sales", name: "Sales", subtitle: "Department", tint: "green", Icon: ShoppingCart, formKey: "omc-supply" },
  { key: "purchase", name: "Purchase", subtitle: "Department", tint: "purple", Icon: Package, formKey: "materials-orders" },
  { key: "accounts", name: "Accounts", subtitle: "Department", tint: "orange", Icon: Calculator, formKey: "finished-goods" },
  { key: "electrical", name: "Electrical", subtitle: "Department", tint: "yellow", Icon: Zap, formKey: "electricity-consumption" },
  { key: "powerPlant", name: "Power Plant", subtitle: "Department", tint: "red", Icon: Factory, formKey: "steam-power-biogas" },
  { key: "production", name: "Main/Production", subtitle: "Department", tint: "indigo", Icon: Waves, formKey: "process-details" },
];

function makeEmpty() {
  return {
    status: "pending", // pending | complete
    updatedAt: null,
    SubmittedBy: null,
    rawStatus: null, // DRAFT/SUBMITTED/LOCKED/NO_SUBMISSION...
    formKey: null,
  };
}

/* ----------------- Master template helpers ----------------- */
function toEditableGrid(section) {
  const cols = section.columns || [];
  const rows = section.rows || [];
  const objects = rows.map((r) => {
    const obj = {};
    cols.forEach((c, idx) => (obj[c] = r[idx] ?? ""));
    return obj;
  });
  return { cols, objects };
}

function asNum(v) {
  if (v === null || v === undefined) return 0;
  const s = String(v).trim();
  if (!s) return 0;
  const n = Number(s.replaceAll(",", ""));
  return Number.isFinite(n) ? n : 0;
}



function buildPayloadFromSections(formKey, sections, previousPayload) {
  switch (formKey) {
case "hr-attendance": {
  const s = sections?.[0];

  // Expect columns: Category | Strength | General | Shift A | Shift B | Shift C
  const rows = (s?.rows || []).slice(0, 5).map((r) => ([
    asNum(r[1]), // Strength
    asNum(r[2]), // General
    asNum(r[3]), // Shift A
    asNum(r[4]), // Shift B
    asNum(r[5]), // Shift C
  ]));

  return { ...(previousPayload || {}), rows };
}

    case "omc-supply": {
      const s = sections?.[0];
      const rows = (s?.rows || []).map((r) => [asNum(r[1]), asNum(r[2]), asNum(r[3]), asNum(r[4]), asNum(r[5]), asNum(r[6]), asNum(r[7])]);
      const locations = (s?.rows || []).map((r) => String(r[0] ?? ""));
      return { ...(previousPayload || {}), locations, rows };
    }

    case "materials-orders": {
      const s1 = sections?.[0];
      const s2 = sections?.[1];

      const qtyRows = s1?.rows || [];
      const find = (name) => {
        const row = qtyRows.find((r) => String(r[0]) === name);
        return row ? asNum(row[1]) : 0;
      };

      const ordersRows = s2?.rows || [];
      const ordersInHand = ordersRows
        .filter((r) => String(r[0] ?? "").trim() !== "")
        .map((r) => ({
          vendor: String(r[0] ?? ""),
          ordered: asNum(r[1]),
          lifted: asNum(r[2]),
          balance: asNum(r[3]),
        }));

      return {
        ...(previousPayload || {}),
        qtyReceived: {
          maize: find("Maize"),
          coal: find("Coal"),
          riceHusk: find("Rice Husk"),
          riceFci: find("Rice FCI"),
        },
        ordersInHand,
      };
    }

    case "finished-goods": {
      const s = sections?.[0];
      const rows = s?.rows || [];
      const findQty = (product) => {
        const row = rows.find((r) => String(r[0]) === product);
        return row ? asNum(row[2]) : 0;
      };
      return {
        ...(previousPayload || {}),
        ethanolKl: findQty("Ethanol"),
        wetcakeMt: findQty("Wetcake (DWGS)"),
        ddgsMt: findQty("DDGS"),
      };
    }

case "electricity-consumption": {
  const DEFAULT_EQUIPMENT = [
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

  const equipment = Array.isArray(payload?.meta?.equipment) && payload.meta.equipment.length
    ? payload.meta.equipment
    : DEFAULT_EQUIPMENT;

  const rawRows = Array.isArray(payload?.rows) ? payload.rows : [];

  const rows = equipment.map((eq, i) => {
    const r = rawRows[i] || {};
    return [eq, r.opening ?? 0, r.closing ?? 0];
  });

  // Optional: total row for UI only (if you want)
  // const total = rows.reduce((sum, r) => sum + (Number(r[2]) - Number(r[1]) || 0), 0);
  // rows.push(["TOTAL", "", total]);

  return [
    {
      title: "Electricity Consumption",
      columns: ["Equipment", "Opening", "Closing"],
      rows,
    },
  ];
}

    case "steam-power-biogas": {
      const s = sections?.[0];
      const rows = s?.rows || [];
      const get = (label) => {
        const row = rows.find((r) => String(r[0]) === label);
        return row ? asNum(row[2]) : 0;
      };
      return {
        ...(previousPayload || {}),
        steamPlant: get("Steam Consumption at Plant"),
        steamMeeDryer: get("Steam Consumption MEE/Dryer"),
        powerConsumption: get("Power Consumption"),
      };
    }

    case "process-details": {
      const sProd = sections?.[0];
      const sParam = sections?.[1];
      const sWash = sections?.[2];

      const toKV = (sec) => {
        const out = {};
        (sec?.rows || []).forEach((r) => {
          out[String(r[0] ?? "")] = asNum(r[1]);
        });
        return out;
      };

      const prodKV = toKV(sProd);
      const paramKV = toKV(sParam);
      const washKV = toKV(sWash);

      return {
        ...(previousPayload || {}),
        production: {
          washToRs: asNum(prodKV["Wash to RS"]),
          rsRemainingFromWash: asNum(prodKV["RS Remaining from Wash"]),
          rsPure: asNum(prodKV["R.S. (Pure)"]),
          rsImpure: asNum(prodKV["R.S. (Impure)"]),
          aaDirectWashToAlcohol: asNum(prodKV["Absolute Alcohol (Direct)"]),
          aaFromRsToAlcohol: asNum(prodKV["Absolute Alcohol (From R.S)"]),
          sdsFromAa: asNum(prodKV["SDS (From AA)"]),
          sdsFromRs: asNum(prodKV["SDS (From RS)"]),
        },
        parameters: {
          starch: asNum(paramKV["Starch"]),
          residualStarch: asNum(paramKV["Residual Starch"]),
          residualSugar: asNum(paramKV["Residual Sugar"]),
          alcoholInWash: asNum(paramKV["Alcohol in Wash"]),
          strengthAvg: asNum(paramKV["Strength (Avg.)"]),
        },
        washGrain: {
          totalWashPrepared: asNum(washKV["Total Wash Prepared"]),
          totalWashDistilledForAlcohol: asNum(washKV["Total Wash Distilled for Alcohol"]),
          totalWashDistilled: asNum(washKV["Total Wash Distilled"]),
          grainDistilled: asNum(washKV["Grain Distilled"]),
        },
      };
    }

    default:
      return previousPayload || {};
  }
}

export default function ManagementDashboard() {
  const toast = useToast();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [historyDate, setHistoryDate] = useState(() => new Date());
const [historyForms, setHistoryForms] = useState([]);

  const [activeDept, setActiveDept] = useState("hr");
  const [editMode, setEditMode] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [stockConfig, setStockConfig] = useState(null);

  const today = useMemo(() => new Date(), []);
  const dateParam = useMemo(() => formatDateYYYYMMDD(today), [today]);

  const nowStr = useMemo(() => {
    const d = new Date();
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }, []);

  const [deptData, setDeptData] = useState(() => {
    const base = {};
    DEPTS.forEach((d) => (base[d.key] = { ...makeEmpty(), formKey: d.formKey }));
    return base;
  });

  const selected = deptData[activeDept];
  function mapEventsToCardItems(events) {
  return (events || []).map((ev) => {
    const who = ev.actor?.username || "System";
    const when = ev.createdAt ? new Date(ev.createdAt).toLocaleString() : "—";
    return {
      title: `${ev.type} • ${who}`,
      description: ev.message || "",
      time: when,
    };
  });
}


  const completedCount = useMemo(() => {
    return Object.values(deptData).filter((d) => d.status === "complete").length;
  }, [deptData]);

  const hasAnyData = completedCount > 0;

  const activeDeptLabel = useMemo(() => {
    return DEPTS.find((d) => d.key === activeDept)?.name || "Department";
  }, [activeDept]);

  // ----- Selected submission state -----
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [sections, setSections] = useState([]); // MASTER TEMPLATE sections (editable)

  // Load overview cards
  useEffect(() => {
    let alive = true;

    async function loadOverview() {
      try {
        const keys = DEPTS.map((d) => d.formKey).filter(Boolean);
        const items = await getManagementOverview(dateParam, keys, false);

        if (!alive) return;

        setDeptData((prev) => {
          const next = { ...prev };
          const byKey = new Map(items.map((it) => [it.key, it]));

          DEPTS.forEach((d) => {
            const it = byKey.get(d.formKey);

            if (!it || it.status === "NO_SUBMISSION" || it.status === "MISSING_TEMPLATE") {
              next[d.key] = {
                ...next[d.key],
                status: "pending",
                rawStatus: it?.status || "NO_SUBMISSION",
                updatedAt: null,
                SubmittedBy: null,
              };
              return;
            }

            const isComplete = it.status === "SUBMITTED" || it.status === "LOCKED";

            next[d.key] = {
              ...next[d.key],
              status: isComplete ? "complete" : "pending",
              rawStatus: it.status,
              updatedAt: it.updatedAt ? new Date(it.updatedAt).toLocaleString() : null,
              SubmittedBy: it.submittedBy || null,
            };
          });

          return next;
        });
      } catch (e) {
        toast.error("Failed to load", "Could not load management overview.", 2500);
      }
    }

    loadOverview();
    return () => {
      alive = false;
    };
  }, [dateParam, toast]);

  // Fetch selected dept submission whenever activeDept changes
  useEffect(() => {
    let alive = true;

    async function loadSelectedSubmission() {
      setEditMode(false);
      setSelectedSubmission(null);
      setSections([]);

      const dept = DEPTS.find((d) => d.key === activeDept);
      if (!dept?.formKey) return;

      try {
  setSubmissionLoading(true);

  const submission = await getFormByDate(dept.formKey, dateParam);

  if (!alive) return;

  // ✅ if backend returns null, build a local "empty" one
  const normalizedSubmission =
    submission ??
    ({
      id: null,
      status: "NO_SUBMISSION",
      payload: {}, // important
      template: { key: dept.formKey, name: dept.name, department: dept.name },
    });

  setSelectedSubmission(normalizedSubmission);

  const payload = normalizedSubmission?.payload ?? {};
  setSections(buildSectionsFromPayload(dept.formKey, payload));
} catch (e) {
  if (!alive) return;
  console.log(e);
  toast.error("Failed to load", "Could not fetch selected submission.", 2500);
} finally {
  if (alive) setSubmissionLoading(false);
}
    }

    loadSelectedSubmission();
    return () => {
      alive = false;
    };
  }, [activeDept, dateParam, toast]);

  function toggleEdit() {
    if (!selectedSubmission) return;
    if (selectedSubmission.status === "LOCKED") {
      toast.error("Locked", "This submission is locked.", 2200);
      return;
    }
    setEditMode((p) => !p);
  }

  async function openStockConfig() {
  setStockOpen(true);
  try {
    // load existing config for the same date as dashboard
    const cfg = await getStockConfigByDate(dateParam);
    setStockConfig(cfg?.payload || null);
  } catch (e) {
    console.log(e);
    toast.error("Failed", "Could not load stock config.", 2500);
    setStockConfig(null);
  }
}

async function saveStockConfig(vals) {
  try {
    const cfg = await upsertStockConfig(dateParam, vals);
    setStockConfig(cfg?.payload || vals);
    setStockOpen(false);
    toast.success("Stock saved", "Opening/closing stock updated.", 2200);
  } catch (e) {
    console.log(e);
    toast.error("Save failed", "Could not save stock config.", 2500);
  }
}

  function updateEditableCell(sectionIndex, rowIndex, colName, value) {
    setSections((prev) => {
      const next = prev.map((s) => ({
        ...s,
        rows: (s.rows || []).map((r) => [...r]),
      }));

      const sec = next[sectionIndex];
      if (!sec) return prev;

      const colIdx = (sec.columns || []).indexOf(colName);
      if (colIdx < 0) return prev;

      if (!sec.rows[rowIndex]) sec.rows[rowIndex] = [];
      sec.rows[rowIndex][colIdx] = value;

      return next;
    });
  }

  // Save manager edits (PATCH /forms/:formKey/manager) using TABLE sections -> payload
  async function saveEditsConfirmed() {
    setConfirmOpen(false);

    const dept = DEPTS.find((d) => d.key === activeDept);
    const formKey = dept?.formKey;

    if (!formKey) {
      toast.error("Missing formKey", "No formKey configured.", 2500);
      return;
    }

    try {
      const prevPayload = selectedSubmission?.payload || {};
      const payloadObj = buildPayloadFromSections(formKey, sections, prevPayload);

      const updated = await managerUpdateSubmission(formKey, dateParam, { payload: payloadObj });

      setSelectedSubmission(updated);
      setSections(buildSectionsFromPayload(formKey, updated?.payload || payloadObj));
      setEditMode(false);

      // refresh overview timestamps
      setDeptData((prev) => ({
        ...prev,
        [activeDept]: {
          ...prev[activeDept],
          updatedAt: nowStr,
          updatedBy: "Manager",
          rawStatus: updated?.status || prev[activeDept]?.rawStatus,
          status:
            updated?.status === "SUBMITTED" || updated?.status === "LOCKED"
              ? "complete"
              : "pending",
        },
      }));

      toast.success("Saved", "Submission updated successfully.", 2500);
    } catch (e) {
      toast.error("Save failed", "Please try again.", 2500);
    }
  }

  // History
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

async function loadAllHistoryForDate(d) {
  const dateStr = formatDateYYYYMMDD(d);
  setHistoryLoading(true);

  try {
    // Fetch ALL forms submissions + events in parallel
    const results = await Promise.all(
      DEPTS.map(async (dept) => {
        const formKey = dept.formKey;

        const [submission, events] = await Promise.all([
          getFormByDate(formKey, dateStr),
          getSubmissionHistory(formKey, dateStr),
        ]);

        const payload = submission?.payload ?? null;
        const sections = buildSectionsFromPayload(formKey, payload);

        // submittedBy: try updatedBy / createdBy if your API returns it, else fallback "—"
        const submittedBy =
          submission?.updatedBy?.username ||
          submission?.createdBy?.username ||
          null;

        return {
          key: dept.key,
          title: `${dept.name} (${formKey})`,
          status: submission?.status || "NO_SUBMISSION",
          submittedBy,
          sections,
          items: mapEventsToCardItems(events),
        };
      })
    );

    setHistoryForms(results);
  } catch (e) {
    console.log(e);
    toast.error("Failed to load history", "Please try again.", 2500);
    setHistoryForms([]);
  } finally {
    setHistoryLoading(false);
  }
}

async function openHistory() {
  setHistoryOpen(true);
  await loadAllHistoryForDate(historyDate);
}

async function handleHistoryDateChange(nextDate) {
  setHistoryDate(nextDate);
  await loadAllHistoryForDate(nextDate);
}

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-7xl px-3 sm:px-3 py-3 space-y-2">
        {/* Overview */}
        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-2">
          <div className="flex items-start justify-between gap-3 pb-2">
            <div>
            </div>

            <div className="text-xs font-semibold rounded-lg bg-slate-100 border border-slate-200 px-3 py-1">
              {completedCount}/{DEPTS.length} Complete
            </div>
          </div>

          <div className=" grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {DEPTS.map((d) => {
              const s = tintStyles(d.tint);
              const data = deptData[d.key];
              const complete = data?.status === "complete";
              const Icon = d.Icon;

              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => {
                    setActiveDept(d.key);
                    setEditMode(false);
                  }}
                  className={[
                    "text-left rounded-2xl border p-4 transition-colors",
                    s.card,
                    d.key === activeDept ? "ring-2 ring-slate-900/10" : "hover:bg-white",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={[
                          "h-9 w-9 rounded-xl border grid place-items-center",
                          s.iconWrap,
                        ].join(" ")}
                      >
                        <Icon className="h-5 w-5" />
                      </div>

                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {d.name}
                        </div>
                        <div className="text-xs text-slate-500">{d.subtitle}</div>
                      </div>
                    </div>

                    <div
                      className={[
                        "text-xs font-semibold rounded-full px-3 py-1 border",
                        complete
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200",
                      ].join(" ")}
                      title={data?.rawStatus || ""}
                    >
                      {complete ? "Complete" : "Pending"}
                    </div>
                  </div>

                  <div className={["mt-4 rounded-xl border px-3 py-2 text-xs", s.inner].join(" ")}>
                    {complete ? (
                      <>
                        <div className="text-slate-700 font-semibold">
                          {data.updatedAt || "—"}
                        </div>
                        <div className="text-slate-500">
                          Submitted by {data.SubmittedBy || "—"}
                        </div>
                      </>
                    ) : (
                      <div className="text-slate-500 text-center py-1">
                        Awaiting submission ({data?.rawStatus || "NO_SUBMISSION"})
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {!hasAnyData ? (
            <div className="mt-3 rounded-2xl border border-indigo-200 bg-indigo-50/30 p-10 text-center">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-100 text-indigo-700 grid place-items-center border border-indigo-200">
                <Database className="h-7 w-7" />
              </div>
              <div className="mt-4 text-sm font-semibold text-slate-900">
                No Data Available
              </div>
              <div className="mt-2 text-sm text-slate-500">
                No department has submitted for this date yet.
              </div>
            </div>
          ) : null}
        </section>

        {/* Master Template editor (with horizontal tabs) */}
<section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-3">
  <div className="flex items-center justify-between gap-3">
    <div>
      <h3 className="text-sm font-semibold text-slate-900">
        Master Template - For Review &amp; Approval
      </h3>
      <div className="text-xs text-slate-500 mt-1">
        {activeDeptLabel} • {dateParam} •{" "}
        <span className="font-semibold">
          {selectedSubmission?.status || "NO_SUBMISSION"}
        </span>
      </div>
    </div>

    <div className="flex items-center gap-2">
      <button
        type="button"
        className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
        onClick={openHistory}
      >
        History
      </button>

      <button
  type="button"
  className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
  onClick={() => downloadDailyReport(dateParam)}
>
  Download Excel
</button>
<button
  type="button"
  className="hidden rounded-xl  bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed hover:bg-indigo-700 inline-flex items-center  gap-2"
  onClick={() => setUsersOpen(true)}
  disabled={true}
>
  <UserPlus className="h-4 w-4" />
  Users
</button>

      <button
        type="button"
        className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        onClick={openStockConfig}
      >
        Stock Configuration
      </button>

      {selectedSubmission ? (
        <button
          type="button"
          onClick={toggleEdit}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          disabled={selectedSubmission?.status === "LOCKED"}
          title={selectedSubmission?.status === "LOCKED" ? "Locked" : ""}
        >
          {editMode ? "Cancel Edit" : "Edit"}
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-400 cursor-not-allowed"
        >
          Edit
        </button>
      )}

      {editMode ? (
        <button
          type="button"
          className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
          onClick={() => setConfirmOpen(true)}
        >
          Save Changes
        </button>
      ) : null}
    </div>
  </div>

  {/* Horizontal tab switcher */}
  <div className="mt-4 rounded-2xl flex justify-between bg-slate-100 p-1 flex items-center gap-2 overflow-x-auto">
    {DEPTS.map((d) => {
      const active = d.key === activeDept;
      const row = deptData[d.key];

      const statusPill =
        row?.status === "complete"
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-rose-50 text-rose-700 border-rose-200";

      return (
        <button
          key={d.key}
          type="button"
          onClick={() => {
            setActiveDept(d.key);
            setEditMode(false);
          }}
          className={[
            "shrink-0 h-10 rounded-2xl px-4 flex items-center gap-2 transition-colors border",
            active
              ? "bg-white text-slate-900 shadow-sm border-slate-200"
              : "bg-transparent text-slate-700 border-transparent hover:bg-white/70 hover:border-slate-200",
          ].join(" ")}
          title={row?.rawStatus || ""}
        >
          {/* <d.Icon className="h-4 w-4" /> */}
          <span className="text-sm font-medium whitespace-nowrap">
            {d.name === "Main/Production" ? "Production" : d.name}
          </span>


        </button>
      );
    })}
  </div>
  {/* Preview panel (same as before) */}
  <div className="mt-2 border border-slate-200 rounded-2xl overflow-hidden">
    {submissionLoading ? (
      <div className="py-16 text-center text-sm text-slate-500">Loading...</div>
    )  : (
  <div className="max-h-[420px] overflow-auto">
    {sections.length === 0 ? (
      <div className="py-10 text-center text-sm text-slate-500">
        No rows in template. Please check the master template setup for{" "}
        {activeDeptLabel}.
      </div>
    ) : (
      <div>
        {sections.map((section, secIdx) => {
          const { cols, objects } = toEditableGrid(section);

          return (
            <div
              key={secIdx}
              className="border-b border-slate-200 last:border-b-0"
            >
              <div className="px-4 py-3 text-sm font-semibold text-indigo-700 bg-indigo-50/40">
                {section.title}
              </div>

              <div className="p-3">
                <table className="w-full text-sm border-separate border-spacing-y-0">
                  <thead>
                    <tr className="text-left text-xs text-slate-600">
                      {cols.map((c) => (
                        <th
                          key={c}
                          className="px-2 py-2 border-b border-slate-200"
                        >
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {objects.map((rowObj, rowIdx) => {
                      const firstCol = cols[0];
                      const isTotal = String(rowObj[firstCol] || "")
                        .toLowerCase()
                        .includes("total");

                      return (
                        <tr
                          key={rowIdx}
                          className={isTotal ? "bg-emerald-50/60" : ""}
                        >
                          {cols.map((c) => {
                            const raw = rowObj[c];
                            const isEmpty =
                              raw === null ||
                              raw === undefined ||
                              String(raw).trim() === "";
                            const val = isEmpty ? "0" : String(raw);

                            const isReadOnlyTotal = isTotal;

                            if (!editMode || isReadOnlyTotal) {
                              return (
                                <td
                                  key={c}
                                  className={[
                                    "px-2 py-2 border-b border-slate-200",
                                    isTotal
                                      ? "font-semibold text-emerald-700"
                                      : "",
                                  ].join(" ")}
                                >
                                  {val}
                                </td>
                              );
                            }

                            return (
                              <td
                                key={c}
                                className="px-2 py-2 border-b border-slate-200"
                              >
                                <input
                                  type="text"
                                  value={val}
                                  onChange={(e) =>
                                    updateEditableCell(
                                      secIdx,
                                      rowIdx,
                                      c,
                                      e.target.value
                                    )
                                  }
                                  className="w-full h-9 rounded-xl bg-slate-100 border border-slate-200 px-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-slate-900/10"
                                />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
)}
  </div>
</section>
      </main>

      <HistoryModal
  open={historyOpen}
  onClose={() => setHistoryOpen(false)}
  title="All Departments - Daily History"
  subtitle="All submitted forms + event logs for selected date"
  date={historyDate}
  onDateChange={handleHistoryDateChange}
  loading={historyLoading}
  forms={historyForms}   // ✅ MULTI-FORM MODE
/>

      <ConfirmModal
        open={confirmOpen}
        title="Save changes?"
        description="This will update the selected department submission payload."
        confirmText="Yes, Save"
        cancelText="Cancel"
        confirmVariant="primary"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={saveEditsConfirmed}
      />

      <UsersModal
  open={usersOpen}
  onClose={() => setUsersOpen(false)}
  // pass these if your modal expects them
  currentUserName={""}
  currentUserEmail={""}
/>

<StockConfigModal
  open={stockOpen}
  onClose={() => setStockOpen(false)}
  initialValues={stockConfig}
  onSave={saveStockConfig}
/>
    </div>
  );
}
