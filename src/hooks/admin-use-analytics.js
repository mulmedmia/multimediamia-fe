import { useQuery } from "@tanstack/react-query";
import { getAdminGamificationAnalytics } from "@/services/admin-analytics.service";

export function useAdminGamificationAnalytics(filters = {}) {
  return useQuery({
    queryKey: ["admin-gamification-analytics", filters],
    queryFn: () => getAdminGamificationAnalytics(filters),
    staleTime: 1000 * 60,
  });
}
