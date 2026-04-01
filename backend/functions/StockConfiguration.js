import { prisma } from "../lib/prismaClient";
import { parseDDMMYYYY } from "./Date";

export async function getStockConfigByDDMMYYYY(req, res) {
  try {
    const raw = req.query?.date;
    const date = parseDDMMYYYY(raw);

    if (!date) {
      return res.status(400).json({
        message: "Invalid date. Use DDMMYYYY (e.g. 07032026)",
      });
    }

    const config = await prisma.stockConfig.findUnique({
      where: { date },
      select: {
        id: true,
        date: true,
        payload: true,
        createdAt: true,
        updatedAt: true,
        createdBy: { select: { id: true, username: true } },
        updatedBy: { select: { id: true, username: true } },
      },
    });

    // If you prefer 404 instead of null:
    // if (!config) return res.status(404).json({ message: "No stock config for this date" });

    return res.json({ config: config || null });
  } catch (err) {
    console.error("getStockConfigByDDMMYYYY error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// What "production" fields you want to total
const PRODUCTION_KEYS = [
  "washToRs",
  "rsRemainingFromWash",
  "rsPure",
  "rsImpure",
  "aaDirectWashToAlcohol",
  "aaFromRsToAlcohol",
  "sdsFromAa",
  "sdsFromRs",
];

function safeNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

function endOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function initTotals() {
  return Object.fromEntries(PRODUCTION_KEYS.map((k) => [k, 0]));
}

function addProductionTotals(acc, payload) {
  const prod = payload?.production || {};
  for (const k of PRODUCTION_KEYS) {
    acc[k] += safeNum(prod[k]);
  }
  return acc;
}

async function sumProduction({ templateId, dateFrom, dateTo }) {
  const where = {
    templateId,
    // optional date filters
    ...(dateFrom || dateTo
      ? { date: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } }
      : {}),
    // Optional: only count submitted
    status: "SUBMITTED",
  };

  const subs = await prisma.formSubmission.findMany({
    where,
    select: { payload: true },
  });

  const totals = initTotals();
  for (const s of subs) addProductionTotals(totals, s.payload);
  return { totals, count: subs.length };
}

/**
 * GET /production/summary?date=YYYY-MM-DD
 *
 * - total: all time
 * - thisMonth: full current month so far (1st -> today)
 * - toDate: month-to-date (1st -> provided date)
 */
export async function getProductionSummary(req, res) {
  try {
    const dateStr = req.query?.date;
    const targetDate = normalizeDateOnly(dateStr) || new Date(); // fallback today

    // resolve templateId for process-details
    const template = await prisma.formTemplate.findUnique({
      where: { key: "process-details" },
      select: { id: true, isActive: true },
    });

    if (!template || !template.isActive) {
      return res.status(404).json({ message: "process-details template not found" });
    }

    const monthStart = startOfMonth(targetDate);
    const monthToDateEnd = endOfDay(targetDate);

    // "thisMonth" as current month-to-today (if you want exactly current date always)
    const today = new Date();
    const thisMonthStart = startOfMonth(today);
    const thisMonthEnd = endOfDay(today);

    const [total, thisMonth, toDate] = await Promise.all([
      sumProduction({ templateId: template.id }),
      sumProduction({ templateId: template.id, dateFrom: thisMonthStart, dateTo: thisMonthEnd }),
      sumProduction({ templateId: template.id, dateFrom: monthStart, dateTo: monthToDateEnd }),
    ]);

    return res.json({
      key: "process-details",
      productionKeys: PRODUCTION_KEYS,
      total,
      thisMonth,
      toDate,
      toDateFor: targetDate.toISOString().slice(0, 10),
    });
  } catch (err) {
    console.error("getProductionSummary error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}