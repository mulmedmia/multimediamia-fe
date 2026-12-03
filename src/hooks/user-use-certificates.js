import { useQuery } from "@tanstack/react-query";
import { searchCertificates } from "@/services/certificate.service";

export const useSearchCertificates = (query) => {
  const trimmed = (query || "").trim();

  return useQuery({
    queryKey: ["certificates", trimmed.toLowerCase()],
    queryFn: () => searchCertificates(trimmed),
    enabled: trimmed.length >= 3,
    staleTime: 1000 * 60 * 5, // 5 menit
    retry: 1,
  });
};
