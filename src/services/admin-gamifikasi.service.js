import api from "@/lib/api";

// Ambil semua tim terdaftar (untuk admin) dengan pagination, search, dan kategori
export const getGamifikasiTeams = async ({
  page = 1,
  limit = 10,
  search = "",
  category_id = "",
  sort_by = "",
  order = "",
} = {}) => {
  const params = new URLSearchParams();
  params.append("page", page);
  params.append("limit", limit);
  if (search && search.trim()) params.append("search", search.trim());
  if (category_id && category_id !== "ALL") params.append("category_id", category_id);
  if (sort_by) params.append("sort_by", sort_by);
  if (order) params.append("order", order);

  const res = await api.get(`/registrations?${params.toString()}`);
  return res.data.data;
};

// Update diamond & xp pendaftaran tim (admin only, wajib reason untuk audit trail)
export const patchRegistrationGamification = async ({ id, diamond, xp, reason }) => {
  const res = await api.patch(`/gamification/registrations/${id}`, {
    diamond,
    xp,
    reason,
  });
  return res.data;
};

// Aliases for backwards compatibility
export const getAllUsers = getGamifikasiTeams;
export const patchUserPoints = patchRegistrationGamification;
