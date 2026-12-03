import api from "@/lib/api";

/**
 * Mencari sertifikat peserta berdasarkan nama lengkap.
 * @param {string} query - Nama peserta (minimal 3 karakter)
 * @returns {Promise<{ certificates: Array, meta: object }>}
 */
export const searchCertificates = async (query) => {
  try {
    const params = new URLSearchParams();
    params.append("q", query.trim());
    const response = await api.get(`/certificates/search?${params.toString()}`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
