import api from "@/lib/api";

export const getNotificationStreamUrl = () => {
  const baseUrl = (api.defaults.baseURL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
  return `${baseUrl}/notifications/stream`;
};

export const getMyNotifications = async ({ limit = 20, offset = 0 } = {}) => {
  const params = new URLSearchParams();
  params.append("limit", limit);
  params.append("offset", offset);
  const res = await api.get(`/notifications?${params.toString()}`);
  return res.data.data;
};

export const markNotificationRead = async (notificationId) => {
  const res = await api.patch(`/notifications/${notificationId}/read`);
  return res.data.data;
};

export const markAllNotificationsRead = async () => {
  const res = await api.patch("/notifications/read-all");
  return res.data.data;
};
