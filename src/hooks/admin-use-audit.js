import { useQuery, useMutation, keepPreviousData } from "@tanstack/react-query";
import {
  getAdminGamificationLedger,
  getAdminSecurityLogs,
  runAdminReconciliation,
} from "@/services/admin-audit.service";
import { toast } from "sonner";

export function useAdminAuditLedger(filters = {}) {
  return useQuery({
    queryKey: ["admin-audit-ledger", filters],
    queryFn: () => getAdminGamificationLedger(filters),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  });
}

export function useAdminSecurityLogs(filters = {}) {
  return useQuery({
    queryKey: ["admin-security-logs", filters],
    queryFn: () => getAdminSecurityLogs(filters),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  });
}

export function useRunReconciliation() {
  return useMutation({
    mutationFn: runAdminReconciliation,
    onSuccess: (data) => {
      const status = data?.summary?.integrity_status;
      if (status === "HEALTHY") {
        toast.success("Audit rekonsiliasi selesai: Integritas saldo & ledger HEALTHY!");
      } else {
        toast.warning("Audit rekonsiliasi menemukan anomali saldo. Periksa detail tabel di bawah.");
      }
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Gagal menjalankan audit rekonsiliasi");
    },
  });
}
