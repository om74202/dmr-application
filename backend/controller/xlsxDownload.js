import ExcelJS from "exceljs";
import path from "path";
import { fileURLToPath } from "url";
import { prisma } from "../lib/prismaClient.js";
import { normalizeDateOnly } from "../functions/Date.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEMPLATE_PATH = path.join(__dirname, "..", "templates", "DMR_Template.xlsx");

// form keys in your system
const FORM_KEYS = [
  "hr-attendance",
  "omc-supply",
  "materials-orders",
  "finished-goods",
  "electricity-consumption",
  "steam-power-biogas",
  "process-details",
];

function fmtYYYYMMDD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dayName(d) {
  return d.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
}

function safeNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function setCell(ws, addr, value) {
  ws.getCell(addr).value = value;
}

/* -------------------- Excel cell value helpers -------------------- */
function cellToText(value) {
  if (value === null || value === undefined) return "";

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  // ExcelJS richText
  if (value?.richText && Array.isArray(value.richText)) {
    return value.richText.map((x) => x.text).join("");
  }

  // Formula cell might be { formula, result }
  if (value?.result !== undefined) {
    return String(value.result);
  }

  // Hyperlink cell might be { text, hyperlink }
  if (value?.text !== undefined) {
    return String(value.text);
  }

  // Fallback
  try {
    return String(value);
  } catch {
    return "";
  }
}

function colLetterToNumber(letter) {
  let col = 0;
  const s = String(letter).toUpperCase().trim();
  for (let i = 0; i < s.length; i++) col = col * 26 + (s.charCodeAt(i) - 64);
  return col;
}

function colLetterToNumber(letter) {
  let col = 0;
  const s = String(letter).toUpperCase().trim();
  for (let i = 0; i < s.length; i++) {
    col = col * 26 + (s.charCodeAt(i) - 64);
  }
  return col; // A=1, B=2, ...
}

/**
 * Find row index by searching a column for exact text match (case-insensitive).
 * Works across ExcelJS versions (does NOT use col.getCell).
 */
function normLabel(s) {
  return String(s ?? "")
    .replace(/\u00A0/g, " ")         // nbsp -> space
    .replace(/[\u2012-\u2015]/g, "-")// various dashes -> "-"
    .replace(/\s+/g, " ")           // collapse spaces
    .trim()
    .toLowerCase();
}

function findRowByLabel(ws, colLetter, label) {
  const colNum = colLetterToNumber(colLetter);
  const target = normLabel(label);

  for (let r = 1; r <= 84; r++) {
    const cellValue = ws.getRow(r).getCell(colNum).value;
    const s = normLabel(cellToText(cellValue));
    if (s === target) return r;
    
  }
  return null;
}

export async function exportDailyReportXlsx(req, res) {
  try {
    const dateStr = req.query?.date;
    const date = normalizeDateOnly(dateStr);
    if (!date) {
      return res
        .status(400)
        .json({ message: "Invalid date. Use YYYY-MM-DD" });
    }

    const dateParam = fmtYYYYMMDD(date);

    // 1) Load template workbook
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(TEMPLATE_PATH);

    // use the first worksheet as template
    const ws = wb.worksheets[0];
    if (!ws) {
      return res.status(500).json({ message: "Template sheet missing" });
    }


    

    // 2) Fetch all submissions for date
    const templates = await prisma.formTemplate.findMany({
      where: { key: { in: FORM_KEYS }, isActive: true },
      select: { id: true, key: true },
    });

    const templateIdByKey = new Map(templates.map((t) => [t.key, t.id]));

    const submissions = await prisma.formSubmission.findMany({
      where: {
        date,
        templateId: { in: templates.map((t) => t.id) },
      },
      select: {
        templateId: true,
        status: true,
        payload: true,
      },
    });

    const submissionByKey = new Map();
    for (const [key, templateId] of templateIdByKey.entries()) {
      const sub = submissions.find((s) => s.templateId === templateId) || null;
      submissionByKey.set(key, sub);
    }

    // 3) Fetch StockConfig for date
    const stock = await prisma.stockConfig.findUnique({
      where: { date },
      select: { payload: true },
    });

    // 4) Fill common header fields (adjust these cell addresses if your template differs)
    // In your sample, Date is in column M row 3, Day in M4
    // ✅ ALSO update the top-right header date fields (change these addresses to match your template)
// setCell(ws, "M2", date);                 // "Date" cell (top-right)
setCell(ws, "M3", fmtYYYYMMDD(date));    // date string cell if template expects text
setCell(ws, "M4", dayName(date));        // "Day" cell
setCell(ws, "M2", date.toLocaleDateString("en-US", { month: "long", year: "numeric" })); // "Month-Year"

    // 5) Fill PROCESS DETAILS (process-details)
    const proc = submissionByKey.get("process-details")?.payload || null;
    if (proc) {
      const production = proc.production || {};
      const parameters = proc.parameters || {};
      const wash = proc.washGrain || {};

      const mapLabelToValue = [
        ["Wash to RS", production.washToRs],
        ["RS  remaining from wash", production.rsRemainingFromWash],
        ["R.S. (Pure)", production.rsPure],
        ["R.S. (Impure)", production.rsImpure],
        ["Total Production",production.totalProduction],
        [
          "Absolute Alcohol (Direct) Wash to Alcohol",
          production.aaDirectWashToAlcohol,
        ],
        ["Absolute Alcohol (From R.S) RS to Alcohol", production.aaFromRsToAlcohol],
        ["SDS (From AA)", production.sdsFromAa],
        ["SDS (From RS)", production.sdsFromRs],

        ["Starch", parameters.starch],
        ["Residual Starch", parameters.residualStarch],
        ["Residual Sugar", parameters.residualSugar],
        ["Alcohol in Wash", parameters.alcoholInWash],
        ["Strength (Avg.)", parameters.strengthAvg],

        ["Total Wash Prepared", wash.totalWashPrepared],
        ["Total Wash Distilled for alcohol", wash.totalWashDistilledForAlcohol],
        ["Total wash distilled", wash.totalWashDistilled],
        ["Grain Distilled", wash.grainDistilled],
      ];

      for (const [label, val] of mapLabelToValue) {
        const row = findRowByLabel(ws, "A", label);
        if (row) ws.getCell(`D${row}`).value = safeNum(val);
      }
    }

    // 6) Fill HR attendance summary (hr-attendance)
    const hr = submissionByKey.get("hr-attendance")?.payload || null;
    if (hr?.rows) {
      const labels = [
        "Contract Workers",
        "- Boiler & Utilities",
        "-  Distillery",
        "-Unskilled labour",
        "Security Guards",
      ];

      labels.forEach((label, idx) => {
        const row =
          findRowByLabel(ws, "G", label) ||
          findRowByLabel(ws, "G", label.replace(/\s+/g, " "));
        if (!row) return;

        const r = hr.rows[idx] || [0, 0, 0, 0];
        const strength = safeNum(r[0]);
        const attendanceTotal = safeNum(r[1]) + safeNum(r[2]) + safeNum(r[3]);

        ws.getCell(`I${row}`).value = strength;
        ws.getCell(`J${row}`).value = attendanceTotal;
      });
    }

    // 7) Fill PURCHASE (materials-orders)
    const pur = submissionByKey.get("materials-orders")?.payload || null;
    if (pur) {
      const qty = pur.qtyReceived || {};
      const qtyMap = [
        ["Maize", qty.maize],
        ["Coal", qty.coal],
        ["Rice Husk", qty.riceHusk],
        ["Rice FCI", qty.riceFci],
      ];

      for (const [item, v] of qtyMap) {
        const row = findRowByLabel(ws, "A", item);
        if (row) ws.getCell(`C${row}`).value = safeNum(v);
      }

// Orders in hand table in template:
// Title row: 25
// Header row: 26
// Data rows: 27..32 (6 rows)
// Next section starts at row 33 (OMC SUPPLY)
const orders = Array.isArray(pur.ordersInHand) ? pur.ordersInHand : [];

const ORDERS_START_ROW = 27;
const ORDERS_LAST_TEMPLATE_ROW = 32;
const NEXT_SECTION_ROW = 33; // "OMC SUPPLY" starts here

const templateRowCount = ORDERS_LAST_TEMPLATE_ROW - ORDERS_START_ROW + 1;
const neededExtraRows = Math.max(0, orders.length - templateRowCount);

if (neededExtraRows > 0) {
  // Insert extra rows BEFORE the next section (row 33)
  // so the OMC section moves down automatically.
  // We'll copy formatting from the last template data row (row 32).
  for (let i = 0; i < neededExtraRows; i++) {
    ws.spliceRows(NEXT_SECTION_ROW, 0, []); // insert an empty row at 33

    const src = ws.getRow(ORDERS_LAST_TEMPLATE_ROW);
    const dst = ws.getRow(ORDERS_LAST_TEMPLATE_ROW + 1);

    // copy height
    dst.height = src.height;

    // copy styles for columns G..K (Vendor, Ordered, Lifted, Balance)
    // (Change the range if your table spans more columns)
    ["G", "H", "I", "J", "K"].forEach((col) => {
      const sCell = src.getCell(col);
      const dCell = dst.getCell(col);

      dCell.style = { ...sCell.style };
      dCell.numFmt = sCell.numFmt;
      dCell.alignment = sCell.alignment;
      dCell.border = sCell.border;
      dCell.fill = sCell.fill;
      dCell.font = sCell.font;

      // clear value in new row
      dCell.value = null;
    });
  }
}

// Now the data area is big enough. Determine new last row.
const ORDERS_END_ROW = ORDERS_START_ROW + Math.max(templateRowCount, orders.length);

// 1) Clear existing values in the whole table area (so old template values don’t remain)
for (let r = ORDERS_START_ROW+1; r <= ORDERS_END_ROW; r++) {
  ws.getCell(`G${r}`).value = null; // vendor
  ws.getCell(`I${r}`).value = null; // ordered
  ws.getCell(`J${r}`).value = null; // lifted
  ws.getCell(`K${r}`).value = null; // balance
}

// 2) Fill orders
orders.forEach((o, idx) => {
  const r = ORDERS_START_ROW + idx+1;

  ws.getCell(`G${r}`).value = String(o.vendor ?? "");
  ws.getCell(`I${r}`).value = safeNum(o.ordered);
  ws.getCell(`J${r}`).value = safeNum(o.lifted);
  ws.getCell(`K${r}`).value = safeNum(o.balance);
});
    }

    // Fill raw material stocks section 
    // Material Movement MIS (rows 53-56, labels in column A)
const misRowItems = [
  { label: "Maize", stockKey: "Maize", qtyKey: "maize" },
  { label: "Rice FCI", stockKey: "Rice", qtyKey: "riceFci" },   // ⚠️ adjust stockKey if you actually store "Rice FCI"
  { label: "Rice Husk", stockKey: "Rice Husk", qtyKey: "riceHusk" },
  { label: "Coal", stockKey: "Coal", qtyKey: "coal" },
];

// ---- CHANGE THESE to match your template columns in the MIS table ----
const MIS_COL = {
  OPENING: "B",
  TOTAL_AVAILABLE:"D",
  RECEIVED: "C",
  CONSUMED: "E", // or DISPATCH
  CLOSING: "F",
};
// --------------------------------------------------------------------

const qtyReceived = pur?.qtyReceived || {};
const stockPayload = stock?.payload || {};

for (const item of misRowItems) {
  const row = findRowByLabel(ws, "A", item.label);
  console.log(item.label, row,)
  if (!row) continue;

  const opening = safeNum(stockPayload?.[item.stockKey]?.opening);
  const consumed = safeNum(
    stockPayload?.[item.stockKey]?.consumed ?? stockPayload?.[item.stockKey]?.dispatch
  );
  const closing = safeNum(stockPayload?.[item.stockKey]?.closing);

  const received = safeNum(qtyReceived?.[item.qtyKey]);

  ws.getCell(`${MIS_COL.OPENING}${row}`).value = opening;
  ws.getCell(`${MIS_COL.RECEIVED}${row}`).value = received;
  ws.getCell(`${MIS_COL.TOTAL_AVAILABLE}${row}`).value = opening+received;
  ws.getCell(`${MIS_COL.CONSUMED}${row}`).value = consumed;
  ws.getCell(`${MIS_COL.CLOSING}${row}`).value = closing;
}

    // 8) Fill SALES (omc-supply)
    // 8) Fill SALES (omc-supply) - dynamic rows like orders
const sales = submissionByKey.get("omc-supply")?.payload || null;

if (sales?.rows && Array.isArray(sales.rows)) {
  // Locations can be in payload.meta.locations OR sales.locations in your older code
  const locations =
    (Array.isArray(sales?.meta?.locations) && sales.meta.locations) ||
    (Array.isArray(sales.locations) && sales.locations) ||
    [];

  const rows = sales.rows;

  // Template layout for OMC SUPPLY section
  const SALES_START_ROW = 36;
  const SALES_LAST_TEMPLATE_ROW = 42; // template has 7 rows
  const NEXT_SECTION_ROW = 43;        // whatever comes after sales starts here

  const templateRowCount = SALES_LAST_TEMPLATE_ROW - SALES_START_ROW + 1;
  const neededExtraRows = Math.max(0, locations.length - templateRowCount);

  // Column map for numeric fields (same as your old colMap, except G is location)
  const colMap = {
    LOCATION: "G",
    BPCL_DFG: "H",
    BPCL_FCI: "I",
    BPCL_NORMAL: "J",
    HPCL_FCI: "K",
    HPCL_NORMAL: "L",
    IOCL_FCI: "M",
    IOCL_NORMAL: "N",
    TOTAL_FCI: "O",
  };

  // 1) If more locations than template rows, insert rows before next section row
  if (neededExtraRows > 0) {
    for (let i = 0; i < neededExtraRows; i++) {
      ws.spliceRows(NEXT_SECTION_ROW, 0, []); // insert empty row at 43

      // Copy style from last template sales row (42) into the new row (43 after insert)
      const src = ws.getRow(SALES_LAST_TEMPLATE_ROW);
      const dst = ws.getRow(SALES_LAST_TEMPLATE_ROW + 1);

      dst.height = src.height;

      // Copy styles for G..O (location + all value columns)
      const colsToCopy = ["G", "H", "I", "J", "K", "L", "M", "N", "O"];
      colsToCopy.forEach((c) => {
        const sCell = src.getCell(c);
        const dCell = dst.getCell(c);

        dCell.style = { ...sCell.style };
        dCell.numFmt = sCell.numFmt;
        dCell.alignment = sCell.alignment;
        dCell.border = sCell.border;
        dCell.fill = sCell.fill;
        dCell.font = sCell.font;

        dCell.value = null;
      });
    }
  }

  // New end row (covers either the template size or the payload size)
  const SALES_END_ROW = SALES_START_ROW + Math.max(templateRowCount, locations.length) - 1;

  // 2) Clear the whole sales range first (so old values don’t remain)
  for (let r = SALES_START_ROW; r <= SALES_END_ROW; r++) {
    ws.getCell(`${colMap.LOCATION}${r}`).value = null;
    ws.getCell(`${colMap.BPCL_DFG}${r}`).value = null;
    ws.getCell(`${colMap.BPCL_FCI}${r}`).value = null;
    ws.getCell(`${colMap.BPCL_NORMAL}${r}`).value = null;
    ws.getCell(`${colMap.HPCL_FCI}${r}`).value = null;
    ws.getCell(`${colMap.HPCL_NORMAL}${r}`).value = null;
    ws.getCell(`${colMap.IOCL_FCI}${r}`).value = null;
    ws.getCell(`${colMap.IOCL_NORMAL}${r}`).value = null;
    ws.getCell(`${colMap.TOTAL_FCI}${r}`).value = null;
  }

  // 3) Fill in the locations and their values row-by-row
  for (let i = 0; i < locations.length; i++) {
    const loc = String(locations[i] ?? "").trim();
    if (!loc) continue;

    const excelRow = SALES_START_ROW + i;

    // Data row from payload
    const r = rows[i] || [0, 0, 0, 0, 0, 0, 0];
    const bpclDfg = safeNum(r[0]);
    const bpclFci = safeNum(r[1]);
    const bpclNorm = safeNum(r[2]);
    const hpclFci = safeNum(r[3]);
    const hpclNorm = safeNum(r[4]);
    const ioclFci = safeNum(r[5]);
    const ioclNorm = safeNum(r[6]);
    const totalFci = bpclFci + hpclFci + ioclFci;

    ws.getCell(`${colMap.LOCATION}${excelRow}`).value = loc;
    ws.getCell(`${colMap.BPCL_DFG}${excelRow}`).value = bpclDfg;
    ws.getCell(`${colMap.BPCL_FCI}${excelRow}`).value = bpclFci;
    ws.getCell(`${colMap.BPCL_NORMAL}${excelRow}`).value = bpclNorm;
    ws.getCell(`${colMap.HPCL_FCI}${excelRow}`).value = hpclFci;
    ws.getCell(`${colMap.HPCL_NORMAL}${excelRow}`).value = hpclNorm;
    ws.getCell(`${colMap.IOCL_FCI}${excelRow}`).value = ioclFci;
    ws.getCell(`${colMap.IOCL_NORMAL}${excelRow}`).value = ioclNorm;
    ws.getCell(`${colMap.TOTAL_FCI}${excelRow}`).value = totalFci;
  }
}

    // 9) Fill POWER PLANT (steam-power-biogas)
// 9) Fill POWER PLANT (steam-power-biogas) - fixed cells D37:D39
const pp = submissionByKey.get("steam-power-biogas")?.payload || null;
if (pp) {
  const values = pp.values || pp; // fallback if older shape exists

  ws.getCell("D37").value = safeNum(values.steamPlant);
  ws.getCell("D38").value = safeNum(values.steamMeeDryer);
  ws.getCell("D39").value = safeNum(values.powerConsumption);
}

    // 10) Fill ELECTRICAL (electricity-consumption)
// 10) Fill ELECTRICAL (electricity-consumption) - Opening, Closing, Consumption + Total
const elec = submissionByKey.get("electricity-consumption")?.payload || null;

if (elec) {
  // Prefer computed rows if present (because consumption already calculated)
  const computedRows = Array.isArray(elec?.computed?.rows) ? elec.computed.rows : null;
  const rawRows = Array.isArray(elec?.rows) ? elec.rows : [];

  // Equipment names list: prefer meta.equipment
  const equipmentList = Array.isArray(elec?.meta?.equipment) ? elec.meta.equipment : [];

  // Template columns for electricity table (adjust if your sheet differs)
  const ELEC_COL = {
    LABEL: "A",
    OPENING: "C",
    CLOSING: "D",
    CONSUMPTION: "E",
  };

  // Fill row by row using template labels (safer than hardcoding row numbers)
  // But since you told exact range, we'll also clear/fill inside it.
  const START_ROW = 72;
  const END_ROW = 81;

  // 1) Clear existing values (so old data doesn't remain)
  for (let r = START_ROW; r <= END_ROW; r++) {
    ws.getCell(`${ELEC_COL.OPENING}${r}`).value = null;
    ws.getCell(`${ELEC_COL.CLOSING}${r}`).value = null;
    ws.getCell(`${ELEC_COL.CONSUMPTION}${r}`).value = null;
  }

  // 2) Fill equipment rows (match by label in column A)
  let totalConsumption = 0;

  // If computed rows exist, they already contain equipment+consumption
  const rowsToUse = computedRows || (equipmentList.length
    ? equipmentList.map((name, i) => ({
        equipment: name,
        opening: rawRows[i]?.opening,
        closing: rawRows[i]?.closing,
        consumption: safeNum(rawRows[i]?.closing) - safeNum(rawRows[i]?.opening),
      }))
    : rawRows.map((r) => ({
        equipment: r.name ?? r.equipment,
        opening: r.opening,
        closing: r.closing,
        consumption: safeNum(r.closing) - safeNum(r.opening),
      }))
  );

  for (const rowObj of rowsToUse) {
    const name = String(rowObj.equipment ?? rowObj.name ?? "").trim();
    
    if (!name) continue;

    const row = findRowByLabel(ws, ELEC_COL.LABEL, name);
    if (!row) continue;

    const opening = safeNum(rowObj.opening);
    const closing = safeNum(rowObj.closing);
    const consumption = safeNum(
      rowObj.consumption ?? (closing - opening)
    );

    ws.getCell(`${ELEC_COL.OPENING}${row}`).value = opening;
    ws.getCell(`${ELEC_COL.CLOSING}${row}`).value = closing;
    ws.getCell(`${ELEC_COL.CONSUMPTION}${row}`).value = consumption;

    totalConsumption += consumption;
  }

  // 3) Total consumption at the end
  // Prefer payload computed totalConsumption if present
  const computedTotal = elec?.computed?.totalConsumption;
  const finalTotal = Number.isFinite(Number(computedTotal))
    ? Number(computedTotal)
    : totalConsumption;

  // Usually the template has a "Total" row label in column A (often row 81).
  // We'll try by label first; fallback to row 81.
  const totalRow =
    findRowByLabel(ws, "A", "Total Consumption") ||
    findRowByLabel(ws, "A", "Total") ||
    END_ROW;

  ws.getCell(`${ELEC_COL.CONSUMPTION}${totalRow}`).value = safeNum(finalTotal);
}

    // 11) Fill ACCOUNTS (finished-goods)
// 11) Fill ACCOUNTS (finished-goods) - fixed cells E63, E65, E66
const fg = submissionByKey.get("finished-goods")?.payload || null;
if (fg) {
  const form = fg.form || fg; // fallback if old shape exists

  // Column E rows 63, 65, 66
  ws.getCell("E63").value = safeNum(form.ethanolKl); // Ethanol (KL)
  ws.getCell("E65").value = safeNum(form.wetcakeMt); // Wet Cake (MT)
  ws.getCell("E66").value = safeNum(form.ddgsMt);    // DDGS (MT)
}

    // 12) Fill STOCK CONFIG (StockConfig payload)
if (stockPayload && typeof stockPayload === "object") {
  const setStock = (label, itemKey) => {
    const row = findRowByLabel(ws, "A", label);
    if (!row) return;

    const opening = safeNum(stockPayload?.[itemKey]?.opening);
    const dispatch = safeNum(stockPayload?.[itemKey]?.dispatch);
    const closing = safeNum(stockPayload?.[itemKey]?.closing);

    // ✅ Map to template columns:
    ws.getCell(`B${row}`).value = opening;   // Opening Stock
    ws.getCell(`D${row}`).value = dispatch;  // Sales/Dispatch  <-- change letter if needed
    ws.getCell(`F${row}`).value = closing;   // Closing Stock
  };

  setStock("Coal", "Coal");
  setStock("Rice Husk", "Rice Husk");
  setStock("Rice", "Rice");
  setStock("Maize", "Maize");
  setStock("DDGS  (MT)", "DDGS"); // label in template, key in payload
  setStock("Ethanol", "Ethanol");
}

    // 13) Name sheet + send as download
    ws.name = dateParam;

    const fileName = `DMR_${dateParam}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

    const buffer = await wb.xlsx.writeBuffer();
    return res.send(Buffer.from(buffer));
  } catch (err) {
    console.error("exportDailyReportXlsx error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
