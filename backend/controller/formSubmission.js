import { normalizeDateOnly } from "../functions/Date.js";
import { prisma } from "../lib/prismaClient.js";

/**
 * Resolve template by formKey.
 */
async function getTemplateOr404(formKey) {
  const template = await prisma.formTemplate.findUnique({
    where: { key: formKey },
    select: { id: true, key: true, name: true, department: true, isActive: true },
  });
  return template;
}

/**
 * POST /forms/:formKey/save?date=YYYY-MM-DD
 * Save draft (upsert). Creates/updates FormSubmission with status DRAFT.
 * Body: { payload: <json> }
 *
 * Auth removed: no req.user checks, no department restrictions.
 */
export async function saveDraft(req, res) {
  try {
    const { formKey } = req.params;
    const { payload } = req.body || {};
    const dateStr = req.query?.date;
    const actorId = req.user.id;

    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });

    if (payload === undefined) {
      return res.status(400).json({ message: "payload is required" });
    }

    const template = await getTemplateOr404(formKey);
    if (!template || !template.isActive) return res.status(404).json({ message: "Form not found" });

    // Auth removed: use a system actorId if you have one, otherwise store null
    const submission = await prisma.formSubmission.upsert({
      where: { templateId_date: { templateId: template.id, date } },
      create: {
        templateId: template.id,
        date,
        status: "DRAFT",
        payload,
        // createdById / updatedById removed (no actor)
        events: {
          create: [
            { type: "CREATED", actorId: actorId, message: "Draft created" },
            { type: "DRAFT_SAVED", actorId: actorId, message: "Draft saved" },
          ],
        },
      },
      update: {
        status: "DRAFT",
        payload,
        events: {
          create: [{ type: "DRAFT_SAVED", actorId: actorId, message: "Draft saved" }],
        },
      },
      select: {
        id: true,
        date: true,
        status: true,
        payload: true,
        updatedAt: true,
        template: { select: { key: true, name: true, department: true } },
        updatedBy: { select: { id: true, username: true, department: true, role: true } },
      },
    });

    return res.json({ submission });
  } catch (err) {
    console.error("saveDraft error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * POST /forms/:formKey/submit?date=YYYY-MM-DD
 * Submit final (upsert). Sets status SUBMITTED.
 * Body: { payload: <json> }
 *
 * Auth removed.
 */
export async function submitForm(req, res) {
  try {
    const { formKey } = req.params;
    const { payload } = req.body || {};
    const dateStr = req.query?.date;
    const actorId = req.user.id;

    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });
    if (payload === undefined) return res.status(400).json({ message: "payload is required" });

    const template = await getTemplateOr404(formKey);
    if (!template || !template.isActive) return res.status(404).json({ message: "Form not found" });

    // Optional: block if already LOCKED
    const existing = await prisma.formSubmission.findUnique({
      where: { templateId_date: { templateId: template.id, date } },
      select: { id: true, status: true },
    });
    if (existing?.status === "LOCKED") {
      return res.status(409).json({ message: "Submission is locked" });
    }

    const submission = await prisma.formSubmission.upsert({
      where: { templateId_date: { templateId: template.id, date } },
      create: {
        templateId: template.id,
        date,
        status: "SUBMITTED",
        payload,
        events: {
          create: [
            { type: "CREATED", actorId: actorId, message: "Submission created" },
            { type: "SUBMITTED", actorId: actorId, message: "Form submitted" },
          ],
        },
      },
      update: {
        status: "SUBMITTED",
        payload,
        events: {
          create: [{ type: "SUBMITTED", actorId: actorId, message: "Form submitted" }],
        },
      },
      select: {
        id: true,
        date: true,
        status: true,
        payload: true,
        updatedAt: true,
        template: { select: { key: true, name: true, department: true } },
        updatedBy: { select: { id: true, username: true, department: true, role: true } },
      },
    });

    return res.json({ submission });
  } catch (err) {
    console.error("submitForm error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * PATCH /forms/:formKey?date=YYYY-MM-DD
 * Update an existing submission.
 * Body: { payload: <json> }
 *
 * Auth removed.
 */
export async function updateSubmission(req, res) {
  try {
    const { formKey } = req.params;
    const { payload } = req.body || {};
    const dateStr = req.query?.date;
    const actorId = req.user?.id || null;

    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });
    if (payload === undefined) return res.status(400).json({ message: "payload is required" });

    const template = await getTemplateOr404(formKey);
    if (!template || !template.isActive) return res.status(404).json({ message: "Form not found" });

    // check existing only to block LOCKED
    const existing = await prisma.formSubmission.findUnique({
      where: { templateId_date: { templateId: template.id, date } },
      select: { id: true, status: true },
    });

    if (existing?.status === "LOCKED") {
      return res.status(409).json({ message: "Submission is locked" });
    }

    const created = !existing;

    const submission = await prisma.formSubmission.upsert({
      where: { templateId_date: { templateId: template.id, date } },
      create: {
        templateId: template.id,
        date,
        status: "DRAFT", // or keep as "DRAFT" since it's an edit endpoint
        payload,
        createdById: actorId,
        updatedById: actorId,
        events: {
          create: [
            { type: "CREATED", actorId, message: "Submission created" },
            { type: "EDITED", actorId, message: "Submission updated" },
          ],
        },
      },
      update: {
        payload,
        updatedById: actorId,
        events: {
          create: [{ type: "EDITED", actorId, message: "Submission updated" }],
        },
      },
      select: {
        id: true,
        date: true,
        status: true,
        payload: true,
        updatedAt: true,
        template: { select: { key: true, name: true, department: true } },
        updatedBy: { select: { id: true, username: true, department: true, role: true } },
      },
    });

    return res.json({ submission, created });
  } catch (err) {
    console.error("updateSubmission error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * GET /forms/:formKey?date=YYYY-MM-DD
 * Get submission for a date by formKey.
 *
 * Auth removed.
 */
export async function getSubmissionByDate(req, res) {
  try {
    const { formKey } = req.params;
    const dateStr = req.query?.date;

    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });

    const template = await getTemplateOr404(formKey);
    if (!template || !template.isActive) return res.status(404).json({ message: "Form not found" });

    const submission = await prisma.formSubmission.findUnique({
      where: { templateId_date: { templateId: template.id, date } },
      select: {
        id: true,
        date: true,
        status: true,
        payload: true,
        createdAt: true,
        updatedAt: true,
        template: { select: { key: true, name: true, department: true } },
        createdBy: { select: { id: true, username: true } },
        updatedBy: { select: { id: true, username: true } },
      },
    });

    return res.json({ submission });
  } catch (err) {
    console.error("getSubmissionByDate error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * GET /forms/:formKey/history?date=YYYY-MM-DD
 * Get events for this submission (timeline/history).
 *
 * Auth removed.
 */
export async function getSubmissionHistory(req, res) {
  try {
    const { formKey } = req.params;
    const dateStr = req.query?.date;

    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });

    const template = await getTemplateOr404(formKey);
    if (!template || !template.isActive) return res.status(404).json({ message: "Form not found" });

    const submission = await prisma.formSubmission.findUnique({
      where: { templateId_date: { templateId: template.id, date } },
      select: { id: true },
    });

    if (!submission) return res.json({ events: [] });

    const events = await prisma.formEvent.findMany({
      where: { submissionId: submission.id,type:"SUBMITTED"},
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        message: true,
        diff: true,
        createdAt: true,
        actor: { select: { id: true, username: true, role: true, department: true } },
      },
    });

    return res.json({ events });
  } catch (err) {
    console.error("getSubmissionHistory error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}



/**
 * GET /management/overview?date=YYYY-MM-DD&keys=hr-attendance,omc-supply,...
 * Returns status per key for that date:
 * { items: [{ key, templateName, department, status, updatedAt, updatedBy, payload }] }
 *
 * NOTE: payload is optional; keep it if you want preview in management UI.
 */
export async function getManagementOverview(req, res) {
  try {
    const dateStr = req.query?.date;
    const keysStr = req.query?.keys || "";

    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });

    const keys = String(keysStr)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (!keys.length) {
      return res.status(400).json({ message: "keys query param is required" });
    }

    // templates for keys
    const templates = await prisma.formTemplate.findMany({
      where: { key: { in: keys }, isActive: true },
      select: { id: true, key: true, name: true, department: true },
    });

    const templateByKey = new Map(templates.map((t) => [t.key, t]));
    const templateIds = templates.map((t) => t.id);

    // submissions for date (for those templates)
    const submissions = await prisma.formSubmission.findMany({
      where: { templateId: { in: templateIds }, date },
      select: {
        id: true,
        templateId: true,
        status: true,
        updatedAt: true,
        payload: true,

        createdBy: { select: { id: true, username: true } },
        updatedBy: { select: { id: true, username: true } },

        // ✅ grab events so we can find who SUBMITTED / last changed
        events: {
          orderBy: { createdAt: "desc" },
          take: 10, // small, enough
          select: {
            type: true,
            createdAt: true,
            actor: { select: { id: true, username: true } },
          },
        },
      },
    });

    const subByTemplateId = new Map(submissions.map((s) => [s.templateId, s]));

    const items = keys.map((key) => {
      const t = templateByKey.get(key);

      if (!t) {
        return {
          key,
          templateName: null,
          department: null,
          status: "MISSING_TEMPLATE",
          updatedAt: null,

          // keep fields consistent
          createdBy: null,
          updatedBy: null,
          submittedBy: null,
          lastActor: null,

          payload: null,
        };
      }

      const s = subByTemplateId.get(t.id);
      if (!s) {
        return {
          key,
          templateName: t.name,
          department: t.department,
          status: "NO_SUBMISSION",
          updatedAt: null,

          createdBy: null,
          updatedBy: null,
          submittedBy: null,
          lastActor: null,

          payload: null,
        };
      }

      // ✅ Prefer SUBMITTED event actor (most accurate "submitted by")
      const submittedEv = (s.events || []).find((e) => e.type === "SUBMITTED");
      const submittedBy = submittedEv?.actor?.username || null;

      // ✅ Useful: last event actor
      const lastEv = (s.events || [])[0] || null;
      const lastActor = lastEv
        ? {
            username: lastEv.actor?.username || "System",
            type: lastEv.type,
            at: lastEv.createdAt,
          }
        : null;

      return {
        key,
        templateName: t.name,
        department: t.department,
        status: s.status,
        updatedAt: s.updatedAt,

        createdBy: s.createdBy?.username || null,
        updatedBy: s.updatedBy?.username || null,

        // ✅ the one you want
        submittedBy,

        lastActor,

        payload: s.payload || null,
      };
    });

    return res.json({ items });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: "Internal server error" });
  }
}


// controller/formSubmission.js
export async function managerUpdateSubmission(req, res) {
  try {
    const actorId = req.user?.id || null;
    const { formKey } = req.params;
    const { payload } = req.body || {};
    const dateStr = req.query?.date;

    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });
    if (payload === undefined) return res.status(400).json({ message: "payload is required" });

    const template = await getTemplateOr404(formKey);
    if (!template || !template.isActive) return res.status(404).json({ message: "Form not found" });

    // check existing only to block LOCKED
    const existing = await prisma.formSubmission.findUnique({
      where: { templateId_date: { templateId: template.id, date } },
      select: { id: true, status: true },
    });

    if (existing?.status === "LOCKED") {
      return res.status(409).json({ message: "Submission is locked" });
    }

    const created = !existing;

    const submission = await prisma.formSubmission.upsert({
      where: { templateId_date: { templateId: template.id, date } },
      create: {
        templateId: template.id,
        date,
        // pick what you want here:
        // - keep as DRAFT so it's not "final"
        // - or SUBMITTED if manager action should count as completion
        status: "DRAFT",
        payload,
        createdById: actorId,
        updatedById: actorId,
        events: {
          create: [
            { type: "CREATED", actorId, message: "Submission created by manager" },
            { type: "MANAGER_EDITED", actorId, message: "Manager created/updated submission" },
          ],
        },
      },
      update: {
        payload,
        updatedById: actorId,
        events: {
          create: [{ type: "MANAGER_EDITED", actorId, message: "Manager updated submission" }],
        },
      },
      select: {
        id: true,
        date: true,
        status: true,
        payload: true,
        updatedAt: true,
        template: { select: { key: true, name: true, department: true } },
        updatedBy: { select: { id: true, username: true, department: true, role: true } },
      },
    });

    return res.json({ submission, created });
  } catch (err) {
    console.error("managerUpdateSubmission error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}



/**
 * GET /stock-config?date=YYYY-MM-DD
 * Returns StockConfig for the date, or null if not present.
 */
export async function getStockConfigByDate(req, res) {
  try {
    const dateStr = req.query?.date;
    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });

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

    return res.json({ config: config || null });
  } catch (err) {
    console.error("getStockConfigByDate error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * PUT /stock-config?date=YYYY-MM-DD
 * Upsert StockConfig for the date.
 * Body: { payload: <json> }
 */
export async function upsertStockConfig(req, res) {
  try {
    const dateStr = req.query?.date;
    const date = normalizeDateOnly(dateStr);
    if (!date) return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD" });

    const actorId = req.user?.id || null;
    const { payload } = req.body || {};
    if (payload === undefined) {
      return res.status(400).json({ message: "payload is required" });
    }

    const config = await prisma.stockConfig.upsert({
      where: { date },
      create: {
        date,
        payload,
        createdById: actorId,
        updatedById: actorId,
      },
      update: {
        payload,
        updatedById: actorId,
      },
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

    return res.json({ config });
  } catch (err) {
    console.error("upsertStockConfig error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}