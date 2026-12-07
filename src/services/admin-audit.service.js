import api from "@/lib/api";

export const getAdminGamificationLedger = async ({
  page = 1,
  limit = 20,
  source_type = "",
  category_id = "",
  search = "",
  registration_id = "",
} = {}) => {
  const params = new URLSearchParams();
  params.append("page", page);
  params.append("limit", limit);
  if (source_type && source_type !== "ALL") params.append("source_type", source_type);
  if (category_id && category_id !== "ALL") params.append("category_id", category_id);
  if (registration_id) params.append("registration_id", registration_id);
  if (search && search.trim()) params.append("search", search.trim());

  const res = await api.get(`/admin/audit/ledger?${params.toString()}`);
  return res.data.data;
};

export const getAdminSecurityLogs = async ({
  page = 1,
  limit = 20,
  event_type = "",
  severity = "",
  search = "",
} = {}) => {
  const params = new URLSearchParams();
  params.append("page", page);
  params.append("limit", limit);
  if (event_type && event_type !== "ALL") params.append("event_type", event_type);
  if (severity && severity !== "ALL") params.append("severity", severity);
  if (search && search.trim()) params.append("search", search.trim());

  const res = await api.get(`/admin/audit/security?${params.toString()}`);
  return res.data.data;
};

export const runAdminReconciliation = async ({ category_id = "" } = {}) => {
  const payload = category_id && category_id !== "ALL" ? { category_id } : {};
  const res = await api.post("/admin/audit/reconcile", payload);
  return res.data.data;
};
