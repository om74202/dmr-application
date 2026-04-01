import { api } from "./axios";

export async function getFormByDate(formKey, date) {
  const res = await api.get(`/forms/${formKey}`, { params: { date } });
  return res.data?.submission || null;
} 

export async function submitForm(formKey, date, payload) {
  const res = await api.post(`/forms/${formKey}/submit`, payload, {
    params: { date },
  });
  return res.data?.submission;
}

export async function getSubmissionHistory(formKey, date) {
  const res = await api.get(`/forms/${formKey}/history`, { params: { date } });
  return res.data?.events || [];
}

export async function saveDraft(formKey, date, payload) {
  const res = await api.post(`/forms/${formKey}/save`, payload, {
    params: { date },
  });
  return res.data?.submission;
}


export async function managerUpdateSubmission(formKey, date, body) {
  const res = await api.patch(`/forms/management/${formKey}`, body, { params: { date } });
  return res.data?.submission || null;
}

export async function getManagementOverview(date, keys) {
  const res = await api.get("/forms/overview", {
    params: {
      date,
      keys: keys.join(","),
    },
  });
  return res.data?.items || [];
}


/**
 * GET /stock-config?date=YYYY-MM-DD
 */
export async function getStockConfigByDate(date) {
  const res = await api.get("/forms/stock-config", { params: { date } });
  return res.data?.config || null;
}

/**
 * PUT /stock-config?date=YYYY-MM-DD
 * body: { payload }
 */
export async function upsertStockConfig(date, payload) {
  const res = await api.put(
    "/forms/stock-config",
    { payload },
    { params: { date } }
  );
  return res.data?.config;
}


export async function downloadDailyReport(dateStr) {
  const res = await api.get("/forms/daily-report", {
    params: { date: dateStr },
    responseType: "blob",
  });

  // filename from header (optional)
  const cd = res.headers["content-disposition"] || "";
  const match = cd.match(/filename="(.+)"/);
  const filename = match?.[1] || `DMR_${dateStr}.xlsx`;

  const blob = new Blob([res.data], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}