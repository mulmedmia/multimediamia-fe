import api from "@/lib/api";

export const getAdminGamificationAnalytics = async ({
  category_id = "",
  days = "all",
} = {}) => {
  const params = new URLSearchParams();
  if (category_id && category_id !== "ALL") params.append("category_id", category_id);
  if (days && days !== "all") params.append("days", days);

  const query = params.toString();
  const res = await api.get(`/admin/gamification/analytics${query ? `?${query}` : ""}`);
  return res.data.data;
};
