import { Router } from "express";
import {
  saveDraft,
  submitForm,
  updateSubmission,
  getSubmissionByDate,
  getSubmissionHistory,
  getManagementOverview,
  getStockConfigByDate,
  upsertStockConfig,
} from "../controller/formSubmission.js";
import { requireFormDepartment } from "../middleware/requireFormDepartment.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRoles } from "../middleware/guard.js";
import { exportDailyReportXlsx } from "../controller/xlsxDownload.js";

const router = Router();
router.get("/overview",requireAuth,requireRoles("MANAGER","MASTER_MANAGER"), getManagementOverview);
router.patch("/management/:formKey", requireFormDepartment, updateSubmission);
router.get(
  "/daily-report",
  requireAuth,
  requireRoles("MANAGER", "MASTER_MANAGER", "ADMIN"),
  exportDailyReportXlsx
);
router.get("/stock-config",getStockConfigByDate)
router.put("/stock-config", upsertStockConfig)
router.get("/:formKey", requireFormDepartment, getSubmissionByDate);
router.get("/:formKey/history", requireFormDepartment, getSubmissionHistory);

router.post("/:formKey/save", requireFormDepartment, saveDraft);
router.post("/:formKey/submit", requireFormDepartment, submitForm);


export default router;