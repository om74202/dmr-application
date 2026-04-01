export function fmtWhen(iso) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return String(iso || "");
  }
}

export function mapEventsToItems(events = []) {
  return events.map((ev) => {
    const who = ev.actor?.username ? `by ${ev.actor.username}` : "by system";
    return {
      title: `${ev.type}${ev.message ? ` — ${ev.message}` : ""}`,
      description: who,
      time: fmtWhen(ev.createdAt),
    };
  });
}

function asNum(val) {
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

export function dateToParam(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(d, n) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

export async function prevDay() {
  const next = addDays(historyDate, -1);
  setHistoryDate(next);
  await loadHistoryForDate(next);
}

export async function nextDay() {
  const next = addDays(historyDate, 1);
  setHistoryDate(next);
  await loadHistoryForDate(next);
}

export function buildSectionsFromPayload(formKey, payload) {
  switch (formKey) {
case "hr-attendance": {
  const rows = Array.isArray(payload?.rows) ? payload.rows : [];
  const labels = [
    "Contract Workers",
    "- Boiler & Utilities",
    "- Distillery",
    "- Unskilled Labour",
    "Security Guards",
  ];

  const sectionRows = labels.map((label, idx) => {
    const r = Array.isArray(rows[idx]) ? rows[idx] : [];

    // Backward compatible:
    // old: [strength, A, B, C]
    // new: [strength, General, A, B, C]
    const strength = asNum(r[0]);

    let general = 0;
    let a = 0;
    let b = 0;
    let c = 0;

    if (r.length >= 5) {
      general = asNum(r[1]);
      a = asNum(r[2]);
      b = asNum(r[3]);
      c = asNum(r[4]);
    } else {
      // old format
      general = 0;
      a = asNum(r[1]);
      b = asNum(r[2]);
      c = asNum(r[3]);
    }

    const total = general + a + b + c;

    return [label, strength, general, a, b, c, total];
  });

  return [
    {
      title: "Attendance Summary",
      columns: ["Category", "Strength", "General", "Shift A", "Shift B", "Shift C", "Total"],
      rows: sectionRows,
    },
  ];
}

    case "omc-supply": {
      const locations =
        payload?.locations ||
        ["Kurnool", "Banglore", "Chennai", "Nandigama", "Visakhapatnam", "Ongole", "Hydrabad"];

      const rows = Array.isArray(payload?.rows) ? payload.rows : [];
      const sectionRows = locations.map((loc, idx) => {
        const r = rows[idx] || [0, 0, 0, 0, 0, 0, 0];
        const bpclDfg = asNum(r[0]);
        const bpclFci = asNum(r[1]);
        const bpclNormal = asNum(r[2]);
        const hpclFci = asNum(r[3]);
        const hpclNormal = asNum(r[4]);
        const ioclFci = asNum(r[5]);
        const ioclNormal = asNum(r[6]);
        const totalFci = bpclFci + hpclFci + ioclFci;

        return [loc, bpclDfg, bpclFci, bpclNormal, hpclFci, hpclNormal, ioclFci, ioclNormal, totalFci];
      });

      return [
        {
          title: "OMC Supply Data",
          columns: ["Location", "BPCL DFG", "BPCL FCI", "BPCL Normal", "HPCL FCI", "HPCL Normal", "IOCL FCI", "IOCL Normal", "Total FCI"],
          rows: sectionRows,
        },
      ];
    }

    case "materials-orders": {
      const qty = payload?.qtyReceived || {};
      const orders = Array.isArray(payload?.ordersInHand) ? payload.ordersInHand : [];

      return [
        {
          title: "Materials Received (MT)",
          columns: ["Item", "Value"],
          rows: [
            ["Maize", asNum(qty.maize)],
            ["Coal", asNum(qty.coal)],
            ["Rice Husk", asNum(qty.riceHusk)],
            ["Rice FCI", asNum(qty.riceFci)],
          ],
        },
        {
          title: "Orders in Hand (MT)",
          columns: ["Vendor", "Ordered", "Lifted", "Balance"],
          rows: orders.map((o) => [String(o.vendor ?? ""), asNum(o.ordered), asNum(o.lifted), asNum(o.balance)]),
        },
      ];
    }

    case "finished-goods": {
      return [
        {
          title: "Finished Goods Dispatched",
          columns: ["Product", "Unit", "Quantity"],
          rows: [
            ["Ethanol", "KL", asNum(payload?.form?.ethanolKl)],
            ["Wetcake (DWGS)", "MT", asNum(payload?.form?.wetcakeMt)],
            ["DDGS", "MT", asNum(payload?.form?.ddgsMt)],
          ],
        },
      ];
    }

    case "electricity-consumption": {
      const defaultEquipment = [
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

      const equipmentList = Array.isArray(payload?.meta?.equipment) && payload.meta.equipment.length
        ? payload.meta.equipment
        : defaultEquipment;

      const computedRows = Array.isArray(payload?.computed?.rows) && payload.computed.rows.length
        ? payload.computed.rows
        : Array.isArray(payload?.rows)
          ? payload.rows.map((r, idx) => {
              const opening = asNum(r?.opening ?? r?.[0]);
              const closing = asNum(r?.closing ?? r?.[1]);
              const name = r?.equipment || equipmentList[idx] || "";
              return {
                equipment: name,
                opening,
                closing,
                consumption: closing - opening,
              };
            })
          : equipmentList.map((name) => ({
              equipment: name,
              opening: 0,
              closing: 0,
              consumption: 0,
            }));

      let total = 0;

      const sectionRows = computedRows.map((r) => {
        const name = r?.equipment || "";
        const opening = asNum(r?.opening);
        const closing = asNum(r?.closing);
        const consumption = asNum(r?.consumption ?? closing - opening);
        total += consumption;
        return [name, opening, closing, consumption];
      });

      sectionRows.push(["TOTAL", "", "", total]);

      return [
        {
          title: "Electricity Consumption",
          columns: ["Equipment / Source", "Opening", "Closing", "Consumption (kWh)"],
          rows: sectionRows,
        },
      ];
    }

    case "steam-power-biogas": {
      return [
        {
          title: "Steam, Power & Biogas Consumption",
          columns: ["Parameter", "Unit", "Value"],
          rows: [
            ["Steam Consumption at Plant", "T", asNum(payload?.values?.steamPlant)],
            ["Steam Consumption MEE/Dryer", "MT", asNum(payload?.values?.steamMeeDryer)],
            ["Power Consumption", "KWH", asNum(payload?.values?.powerConsumption)],
          ],
        },
      ];
    }

    case "process-details": {
      const prod = payload?.production || {};
      const params = payload?.parameters || {};
      const wash = payload?.washGrain || {};

      const totalProduction = asNum(prod?.aaDirectWashToAlcohol) + asNum(prod?.aaFromRsToAlcohol);

      return [
        {
          title: "Production Details (KL)",
          columns: ["Item", "Value"],
          rows: [
            ["Wash to RS", asNum(prod?.washToRs)],
            ["RS Remaining from Wash", asNum(prod?.rsRemainingFromWash)],
            ["R.S. (Pure)", asNum(prod?.rsPure)],
            ["R.S. (Impure)", asNum(prod?.rsImpure)],
            ["Absolute Alcohol (Direct)", asNum(prod?.aaDirectWashToAlcohol)],
            ["Absolute Alcohol (From R.S)", asNum(prod?.aaFromRsToAlcohol)],
            ["TOTAL PRODUCTION", totalProduction],
            ["SDS (From AA)", asNum(prod?.sdsFromAa)],
            ["SDS (From RS)", asNum(prod?.sdsFromRs)],
          ],
        },
        {
          title: "Process Parameters",
          columns: ["Parameter", "Value"],
          rows: [
            ["Starch", asNum(params?.starch)],
            ["Residual Starch", asNum(params?.residualStarch)],
            ["Residual Sugar", asNum(params?.residualSugar)],
            ["Alcohol in Wash", asNum(params?.alcoholInWash)],
            ["Strength (Avg.)", asNum(params?.strengthAvg)],
          ],
        },
        {
          title: "Wash & Grain",
          columns: ["Item", "Value"],
          rows: [
            ["Total Wash Prepared", asNum(wash?.totalWashPrepared)],
            ["Total Wash Distilled for Alcohol", asNum(wash?.totalWashDistilledForAlcohol)],
            ["Total Wash Distilled", asNum(wash?.totalWashDistilled)],
            ["Grain Distilled", asNum(wash?.grainDistilled)],
          ],
        },
      ];
    }

    default:
      return [];
  }
}
