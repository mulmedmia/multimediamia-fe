"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  History,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Gem,
  Zap,
  ShieldCheck,
  Activity,
  FileSpreadsheet,
  X,
} from "lucide-react";
import { useAuthContext } from "@/providers/AuthProvider";
import { useAdminCategories } from "@/hooks/admin-use-categories";
import {
  useAdminAuditLedger,
  useAdminSecurityLogs,
  useRunReconciliation,
} from "@/hooks/admin-use-audit";
import { getAdminGamificationLedger, getAdminSecurityLogs } from "@/services/admin-audit.service";
import { exportToExcel } from "@/lib/export-excel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const PAGE_SIZE = 15;

const SOURCE_LABELS = {
  MISSION_APPROVED: { label: "Misi Disetujui", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  REDEEM_SPENT: { label: "Redeem Hadiah", cls: "bg-rose-500/15 text-rose-400 border-rose-500/30" },
  REDEEM_REWARD_XP: { label: "Konversi XP", cls: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30" },
  REFERRAL_APPROVED: { label: "Referral ACC", cls: "bg-violet-500/15 text-violet-400 border-violet-500/30" },
  REFERRAL_REVERSED: { label: "Referral Batal", cls: "bg-orange-500/15 text-orange-400 border-orange-500/30" },
  ADMIN_ADJUSTMENT: { label: "Koreksi Admin", cls: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

const SEVERITY_BADGES = {
  CRITICAL: "bg-red-600/20 text-red-400 border-red-500/40",
  HIGH: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  MEDIUM: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  LOW: "bg-slate-500/15 text-slate-300 border-slate-500/30",
};

const EVENT_TYPE_OPTIONS = [
  "RATE_LIMIT_EXCEEDED",
  "AUTH_RATE_LIMIT_EXCEEDED",
  "UNAUTHORIZED_ADMIN_ACCESS",
  "IDOR_ATTEMPT",
  "DOUBLE_CLAIM_ATTEMPT",
  "SUSPICIOUS_URL_BLOCKED",
  "INVALID_REWARD_RANGE",
  "SELF_REFERRAL_ATTEMPT",
  "DEPRECATED_ENDPOINT_ACCESS",
];

function formatDateTime(value) {
  if (!value) return "-";
  try {
    return (
      new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }) + " WIB"
    );
  } catch {
    return value;
  }
}

function formatDelta(val) {
  const num = Number(val || 0);
  if (num > 0) return `+${num.toLocaleString("id-ID")}`;
  return num.toLocaleString("id-ID");
}

export default function AdminAuditLogPage() {
  const { user } = useAuthContext();
  const [activeTab, setActiveTab] = useState("ledger");

  // Ledger state
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerSource, setLedgerSource] = useState("ALL");
  const [ledgerCategory, setLedgerCategory] = useState("ALL");
  const [ledgerSearchInput, setLedgerSearchInput] = useState("");
  const [ledgerSearch, setLedgerSearch] = useState("");

  // Security state
  const [secPage, setSecPage] = useState(1);
  const [secSeverity, setSecSeverity] = useState("ALL");
  const [secEventType, setSecEventType] = useState("ALL");
  const [secSearchInput, setSecSearchInput] = useState("");
  const [secSearch, setSecSearch] = useState("");

  // Reconciliation result state
  const [reconcileResult, setReconcileResult] = useState(null);
  const [reconcileFilter, setReconcileFilter] = useState("ANOMALY"); // "ANOMALY" | "ALL"
  const [showAllDiscrepancies, setShowAllDiscrepancies] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setLedgerSearch(ledgerSearchInput.trim());
      setLedgerPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [ledgerSearchInput]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSecSearch(secSearchInput.trim());
      setSecPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [secSearchInput]);

  const { data: categoriesData } = useAdminCategories({ limit: 100 });
  const categories = categoriesData?.categories || [];

  const ledgerQuery = useAdminAuditLedger({
    page: ledgerPage,
    limit: PAGE_SIZE,
    source_type: ledgerSource,
    category_id: ledgerCategory,
    search: ledgerSearch,
  });

  const securityQuery = useAdminSecurityLogs({
    page: secPage,
    limit: PAGE_SIZE,
    severity: secSeverity,
    event_type: secEventType,
    search: secSearch,
  });

  const reconcileMutation = useRunReconciliation();

  const handleRunReconcile = () => {
    reconcileMutation.mutate(
      { category_id: ledgerCategory },
      {
        onSuccess: (data) => {
          setReconcileResult(data);
          setShowAllDiscrepancies(false);
          setReconcileFilter((data?.summary?.anomaly_teams ?? 0) > 0 ? "ANOMALY" : "ALL");
        },
      }
    );
  };

  const handleExportLedger = async () => {
    try {
      setIsExporting(true);
      const data = await getAdminGamificationLedger({
        page: 1,
        limit: 500,
        source_type: ledgerSource,
        category_id: ledgerCategory,
        search: ledgerSearch,
      });
      const rows = (data?.entries || []).map((e, i) => ({
        no: i + 1,
        waktu: formatDateTime(e.created_at),
        tim: e.registration?.team_name || e.owner?.name || "-",
        kategori: e.category?.name || "-",
        sumber: SOURCE_LABELS[e.source_type]?.label || e.source_type,
        delta_xp: formatDelta(e.delta_xp),
        xp_before_after: `${e.xp_before} -> ${e.xp_after}`,
        delta_diamond: formatDelta(e.delta_diamond),
        diamond_before_after: `${e.diamond_before} -> ${e.diamond_after}`,
        pelaku: e.actor?.name || "System",
        alasan: e.reason || "-",
      }));

      await exportToExcel({
        pageTitle: "AUDIT TRAIL MUTASI POIN GAMIFIKASI MIA 2026",
        accountName: user?.name || "Admin",
        fileName: `audit_ledger_gamifikasi_${new Date().toISOString().slice(0, 10)}`,
        columns: [
          { header: "No", key: "no", width: 6, align: "center" },
          { header: "Waktu", key: "waktu", width: 22 },
          { header: "Nama Tim", key: "tim", width: 22 },
          { header: "Kategori", key: "kategori", width: 18 },
          { header: "Sumber Mutasi", key: "sumber", width: 18 },
          { header: "Delta XP", key: "delta_xp", width: 12, align: "center" },
          { header: "XP (Sebelum -> Sesudah)", key: "xp_before_after", width: 22, align: "center" },
          { header: "Delta Diamond", key: "delta_diamond", width: 14, align: "center" },
          { header: "Diamond (Sebelum -> Sesudah)", key: "diamond_before_after", width: 24, align: "center" },
          { header: "Aktor", key: "pelaku", width: 18 },
          { header: "Alasan / Referensi", key: "alasan", width: 35 },
        ],
        data: rows,
      });
      toast.success("Laporan Audit Ledger berhasil diunduh (.xlsx)");
    } catch {
      toast.error("Gagal mengekspor laporan Audit Ledger");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSecurity = async () => {
    try {
      setIsExporting(true);
      const data = await getAdminSecurityLogs({
        page: 1,
        limit: 200,
        severity: secSeverity,
        event_type: secEventType,
        search: secSearch,
      });
      const rows = (data?.logs || []).map((l, i) => ({
        no: i + 1,
        waktu: formatDateTime(l.created_at),
        severity: l.severity,
        event_type: l.event_type,
        status_code: l.status_code || "-",
        endpoint: `${l.method || ""} ${l.endpoint || ""}`.trim(),
        user: l.user ? `${l.user.name} (${l.user.email})` : "Anonim",
        ip: l.ip_address || "-",
        reason: l.reason || "-",
      }));

      await exportToExcel({
        pageTitle: "SECURITY & ANTI-CHEAT AUDIT LOG MIA 2026",
        accountName: user?.name || "Admin",
        fileName: `security_audit_log_${new Date().toISOString().slice(0, 10)}`,
        columns: [
          { header: "No", key: "no", width: 6, align: "center" },
          { header: "Waktu", key: "waktu", width: 22 },
          { header: "Severity", key: "severity", width: 12, align: "center" },
          { header: "Event Type", key: "event_type", width: 26 },
          { header: "HTTP", key: "status_code", width: 8, align: "center" },
          { header: "Endpoint", key: "endpoint", width: 32 },
          { header: "Pengguna", key: "user", width: 26 },
          { header: "IP Address", key: "ip", width: 16 },
          { header: "Alasan / Detail", key: "reason", width: 40 },
        ],
        data: rows,
      });
      toast.success("Laporan Security Audit Log berhasil diunduh (.xlsx)");
    } catch {
      toast.error("Gagal mengekspor Security Audit Log");
    } finally {
      setIsExporting(false);
    }
  };

  const ledgerEntries = ledgerQuery.data?.entries || [];
  const ledgerMeta = ledgerQuery.data?.meta || { total: 0, page: 1, totalPages: 1 };

  const securityLogs = securityQuery.data?.logs || [];
  const securitySummary = securityQuery.data?.summary || {
    total: 0,
    last_24h: 0,
    by_severity: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
  };
  const securityMeta = securityQuery.data?.meta || { total: 0, page: 1, totalPages: 1 };

  const allDiscrepancies = reconcileResult?.discrepancies || [];
  const filteredDiscrepancies =
    reconcileFilter === "ANOMALY"
      ? allDiscrepancies.filter((d) => d.status === "ANOMALY")
      : allDiscrepancies;
  const visibleDiscrepancies = showAllDiscrepancies
    ? filteredDiscrepancies
    : filteredDiscrepancies.slice(0, 15);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight flex items-center gap-2.5">
            <ShieldAlert className="h-7 w-7 text-amber-400 shrink-0" />
            <span>Audit Trail & Security Log</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Pemantauan mutasi XP & Diamond (<em className="italic">append-only</em>), deteksi anomali saldo, dan catatan insiden anti-cheat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            onClick={handleRunReconcile}
            disabled={reconcileMutation.isPending}
            className="bg-gradient-to-r from-[#FF5722] to-[#E01C20] hover:from-[#e04515] hover:to-[#c4181c] text-white rounded-xl text-xs font-semibold px-4 cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4 mr-1.5" />
            {reconcileMutation.isPending ? "Mengaudit Saldo..." : "Jalankan Audit Rekonsiliasi"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isExporting}
            onClick={activeTab === "ledger" ? handleExportLedger : handleExportSecurity}
            className="rounded-xl bg-input/40 border-border/50 text-xs cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 mr-1.5 text-emerald-400" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Reconciliation Result Banner */}
      {reconcileResult && (
        <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl overflow-hidden">
          <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4 border-b border-border/40">
            <div className="flex items-center gap-3">
              {reconcileResult.summary?.integrity_status === "HEALTHY" ? (
                <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                </div>
              ) : (
                <div className="h-10 w-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-rose-400" />
                </div>
              )}
              <div>
                <CardTitle className="text-base flex flex-wrap items-center gap-2">
                  <span>Hasil Audit Rekonsiliasi Saldo</span>
                  <Badge
                    className={
                      reconcileResult.summary?.integrity_status === "HEALTHY"
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                        : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                    }
                  >
                    {reconcileResult.summary?.integrity_status}
                  </Badge>
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Diperiksa pada {formatDateTime(reconcileResult.checked_at)}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setReconcileResult(null)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-border/40 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] text-muted-foreground leading-snug">Total Tim Diperiksa</p>
                <p className="text-xl font-bold text-foreground">
                  {reconcileResult.summary?.total_teams ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] text-emerald-300 leading-snug">Saldo Konsisten</p>
                <p className="text-xl font-bold text-emerald-400">
                  {reconcileResult.summary?.consistent_teams ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/[0.06] border border-amber-500/20 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] text-amber-300 leading-snug">Delta Legacy Pra-v2</p>
                <p className="text-xl font-bold text-amber-400">
                  {reconcileResult.summary?.legacy_delta_teams ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/[0.06] border border-rose-500/20 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] text-rose-300 leading-snug">Anomali Saldo</p>
                <p className="text-xl font-bold text-rose-400">
                  {reconcileResult.summary?.anomaly_teams ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-cyan-500/[0.06] border border-cyan-500/20 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] text-cyan-300 leading-snug">Anomali Rantai Ledger</p>
                <p className="text-xl font-bold text-cyan-400">
                  {reconcileResult.summary?.ledger_chain_anomalies ?? 0}
                </p>
              </div>
            </div>

            {allDiscrepancies.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={reconcileFilter === "ANOMALY" ? "default" : "outline"}
                      onClick={() => {
                        setReconcileFilter("ANOMALY");
                        setShowAllDiscrepancies(false);
                      }}
                      className={`h-7 rounded-lg text-[11px] cursor-pointer ${
                        reconcileFilter === "ANOMALY"
                          ? "bg-rose-600 hover:bg-rose-700 text-white"
                          : "bg-input/40 border-border/50 text-muted-foreground"
                      }`}
                    >
                      Hanya Anomali ({reconcileResult.summary?.anomaly_teams ?? 0})
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={reconcileFilter === "ALL" ? "default" : "outline"}
                      onClick={() => {
                        setReconcileFilter("ALL");
                        setShowAllDiscrepancies(false);
                      }}
                      className={`h-7 rounded-lg text-[11px] cursor-pointer ${
                        reconcileFilter === "ALL"
                          ? "bg-amber-600 hover:bg-amber-700 text-white"
                          : "bg-input/40 border-border/50 text-muted-foreground"
                      }`}
                    >
                      Semua Selisih ({allDiscrepancies.length}
                      {(reconcileResult.summary?.legacy_delta_teams ?? 0) +
                        (reconcileResult.summary?.anomaly_teams ?? 0) >
                      allDiscrepancies.length
                        ? ` dari ${
                            (reconcileResult.summary?.legacy_delta_teams ?? 0) +
                            (reconcileResult.summary?.anomaly_teams ?? 0)
                          }`
                        : ""}
                      )
                    </Button>
                  </div>

                  {filteredDiscrepancies.length > 0 && (
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>
                        Menampilkan {visibleDiscrepancies.length} dari {filteredDiscrepancies.length} data
                      </span>
                      {filteredDiscrepancies.length > 15 && (
                        <Button
                          type="button"
                          variant="link"
                          size="sm"
                          onClick={() => setShowAllDiscrepancies((prev) => !prev)}
                          className="h-auto p-0 text-[11px] text-amber-400 cursor-pointer"
                        >
                          {showAllDiscrepancies ? "Tampilkan 15" : "Lihat semua"}
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {filteredDiscrepancies.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>
                      Tidak ditemukan anomali integritas pasca-v2.0. Selisih yang ada seluruhnya merupakan data historis pra-v2.0.
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border/40 overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border/40 hover:bg-transparent">
                          <TableHead className="text-xs w-[110px]">Status</TableHead>
                          <TableHead className="text-xs">Tim / Kategori</TableHead>
                          <TableHead className="text-xs whitespace-nowrap">XP (Aktual vs Hitung)</TableHead>
                          <TableHead className="text-xs whitespace-nowrap">Diamond (Aktual vs Hitung)</TableHead>
                          <TableHead className="text-xs">Catatan Audit</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleDiscrepancies.map((d) => (
                          <TableRow key={d.registration_id} className="border-border/30">
                            <TableCell className="whitespace-nowrap">
                              <Badge
                                className={
                                  d.status === "ANOMALY"
                                    ? "bg-rose-500/15 text-rose-400 border-rose-500/30 text-[10px]"
                                    : "bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px]"
                                }
                              >
                                {d.status === "ANOMALY" ? "Anomali" : "Legacy Pra-v2"}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-[180px]">
                              <div className="font-medium text-xs text-foreground truncate" title={d.team_name}>
                                {d.team_name}
                              </div>
                              <div className="text-[11px] text-muted-foreground truncate">
                                {d.category_name}
                              </div>
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <span className="text-amber-400 font-semibold">
                                {d.actual_xp.toLocaleString("id-ID")}
                              </span>{" "}
                              vs <span>{d.expected_xp.toLocaleString("id-ID")}</span>{" "}
                              <span className="text-muted-foreground">({formatDelta(d.diff_xp)})</span>
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <span className="text-cyan-400 font-semibold">
                                {d.actual_diamond.toLocaleString("id-ID")}
                              </span>{" "}
                              vs <span>{d.expected_diamond.toLocaleString("id-ID")}</span>{" "}
                              <span className="text-muted-foreground">({formatDelta(d.diff_diamond)})</span>
                            </TableCell>
                            <TableCell className="text-[11px] text-muted-foreground min-w-[200px] max-w-[280px] whitespace-normal leading-relaxed">
                              {d.note}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-[#0F121A] border border-border/50 p-1 rounded-xl">
          <TabsTrigger
            value="ledger"
            className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-mia-orange data-[state=active]:to-mia-red data-[state=active]:text-white text-xs sm:text-sm cursor-pointer"
          >
            <History className="h-4 w-4 mr-1.5" />
            Mutasi Poin (Ledger)
            <Badge variant="secondary" className="ml-2 text-[10px] bg-white/10 text-foreground">
              {ledgerMeta.total}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="security"
            className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-mia-orange data-[state=active]:to-mia-red data-[state=active]:text-white text-xs sm:text-sm cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4 mr-1.5" />
            Security Events
            <Badge variant="secondary" className="ml-2 text-[10px] bg-white/10 text-foreground">
              {securitySummary.total}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: IMMUTABLE POINT LEDGER */}
        <TabsContent value="ledger" className="space-y-4">
          <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
            <CardContent className="p-4 space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={ledgerSearchInput}
                    onChange={(e) => setLedgerSearchInput(e.target.value)}
                    placeholder="Cari tim, email, aktor, atau alasan..."
                    className="pl-9 bg-input/40 border-border/50 rounded-xl text-sm"
                  />
                </div>
                <Select
                  value={ledgerSource}
                  onValueChange={(val) => {
                    setLedgerSource(val);
                    setLedgerPage(1);
                  }}
                >
                  <SelectTrigger className="w-full md:w-48 bg-input/40 border-border/50 rounded-xl text-xs">
                    <SelectValue placeholder="Sumber Mutasi" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0F121A] border-border/50">
                    <SelectItem value="ALL">Semua Sumber</SelectItem>
                    {Object.entries(SOURCE_LABELS).map(([key, cfg]) => (
                      <SelectItem key={key} value={key}>
                        {cfg.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={ledgerCategory}
                  onValueChange={(val) => {
                    setLedgerCategory(val);
                    setLedgerPage(1);
                  }}
                >
                  <SelectTrigger className="w-full md:w-48 bg-input/40 border-border/50 rounded-xl text-xs">
                    <SelectValue placeholder="Kategori Lomba" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0F121A] border-border/50">
                    <SelectItem value="ALL">Semua Kategori</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.category_id} value={cat.category_id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => ledgerQuery.refetch()}
                  className="rounded-xl bg-input/40 border-border/50 shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${ledgerQuery.isFetching ? "animate-spin" : ""}`} />
                </Button>
              </div>

              {/* Table */}
              <div className="rounded-xl border border-border/40 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/40 hover:bg-transparent">
                      <TableHead className="text-xs">Waktu</TableHead>
                      <TableHead className="text-xs">Tim & Kategori</TableHead>
                      <TableHead className="text-xs">Sumber</TableHead>
                      <TableHead className="text-xs">Mutasi XP</TableHead>
                      <TableHead className="text-xs">Mutasi Diamond</TableHead>
                      <TableHead className="text-xs">Aktor</TableHead>
                      <TableHead className="text-xs">Alasan / Catatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ledgerQuery.isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i} className="border-border/30">
                          <TableCell colSpan={7}>
                            <Skeleton className="h-9 w-full bg-white/5" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : ledgerEntries.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-10 text-sm text-muted-foreground">
                          Belum ada catatan mutasi di GamificationLedger.
                        </TableCell>
                      </TableRow>
                    ) : (
                      ledgerEntries.map((entry) => {
                        const src = SOURCE_LABELS[entry.source_type] || {
                          label: entry.source_type,
                          cls: "bg-white/10 text-foreground border-white/20",
                        };
                        return (
                          <TableRow key={entry.ledger_id} className="border-border/30">
                            <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                              {formatDateTime(entry.created_at)}
                            </TableCell>
                            <TableCell>
                              <div className="text-xs font-semibold text-foreground">
                                {entry.registration?.team_name || entry.owner?.name || "-"}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {entry.category?.name || "-"}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge className={`${src.cls} border text-[10px] whitespace-nowrap`}>
                                {src.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <div
                                className={`text-xs font-bold flex items-center gap-1 ${
                                  entry.delta_xp > 0
                                    ? "text-emerald-400"
                                    : entry.delta_xp < 0
                                    ? "text-rose-400"
                                    : "text-muted-foreground"
                                }`}
                              >
                                <Zap className="h-3 w-3" />
                                {formatDelta(entry.delta_xp)} XP
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {entry.xp_before} → {entry.xp_after}
                              </div>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <div
                                className={`text-xs font-bold flex items-center gap-1 ${
                                  entry.delta_diamond > 0
                                    ? "text-cyan-400"
                                    : entry.delta_diamond < 0
                                    ? "text-rose-400"
                                    : "text-muted-foreground"
                                }`}
                              >
                                <Gem className="h-3 w-3" />
                                {formatDelta(entry.delta_diamond)}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {entry.diamond_before} → {entry.diamond_after}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs text-foreground">
                                {entry.actor?.name || "System"}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {entry.actor?.role || "-"}
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground max-w-xs">
                              {entry.reason || "-"}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                <span>
                  Halaman {ledgerMeta.page} dari {ledgerMeta.totalPages} ({ledgerMeta.total} catatan)
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={ledgerPage <= 1}
                    onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg bg-input/40 border-border/50 text-xs cursor-pointer"
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={ledgerPage >= ledgerMeta.totalPages}
                    onClick={() => setLedgerPage((p) => p + 1)}
                    className="rounded-lg bg-input/40 border-border/50 text-xs cursor-pointer"
                  >
                    Selanjutnya
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: SECURITY AUDIT LOG */}
        <TabsContent value="security" className="space-y-4">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
              <CardContent className="p-4 h-full flex flex-col justify-between gap-2">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 leading-snug">
                  <Activity className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>Total Events</span>
                </p>
                <p className="text-2xl font-bold text-foreground">{securitySummary.total}</p>
              </CardContent>
            </Card>
            <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
              <CardContent className="p-4 h-full flex flex-col justify-between gap-2">
                <p className="text-xs text-muted-foreground leading-snug">24 Jam Terakhir</p>
                <p className="text-2xl font-bold text-cyan-400">{securitySummary.last_24h}</p>
              </CardContent>
            </Card>
            <Card className="bg-[#0F121A]/90 border border-rose-500/20 rounded-2xl">
              <CardContent className="p-4 h-full flex flex-col justify-between gap-2">
                <p className="text-xs text-rose-300 leading-snug">High / Critical</p>
                <p className="text-2xl font-bold text-rose-400">
                  {(securitySummary.by_severity?.HIGH || 0) +
                    (securitySummary.by_severity?.CRITICAL || 0)}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-[#0F121A]/90 border border-amber-500/20 rounded-2xl">
              <CardContent className="p-4 h-full flex flex-col justify-between gap-2">
                <p className="text-xs text-amber-300 leading-snug">Medium / Low</p>
                <p className="text-2xl font-bold text-amber-400">
                  {(securitySummary.by_severity?.MEDIUM || 0) +
                    (securitySummary.by_severity?.LOW || 0)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
            <CardContent className="p-4 space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={secSearchInput}
                    onChange={(e) => setSecSearchInput(e.target.value)}
                    placeholder="Cari IP, endpoint, user, atau alasan..."
                    className="pl-9 bg-input/40 border-border/50 rounded-xl text-sm"
                  />
                </div>
                <Select
                  value={secSeverity}
                  onValueChange={(val) => {
                    setSecSeverity(val);
                    setSecPage(1);
                  }}
                >
                  <SelectTrigger className="w-full md:w-40 bg-input/40 border-border/50 rounded-xl text-xs">
                    <SelectValue placeholder="Severity" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0F121A] border-border/50">
                    <SelectItem value="ALL">Semua Severity</SelectItem>
                    <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                    <SelectItem value="HIGH">HIGH</SelectItem>
                    <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                    <SelectItem value="LOW">LOW</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={secEventType}
                  onValueChange={(val) => {
                    setSecEventType(val);
                    setSecPage(1);
                  }}
                >
                  <SelectTrigger className="w-full md:w-56 bg-input/40 border-border/50 rounded-xl text-xs">
                    <SelectValue placeholder="Tipe Event" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0F121A] border-border/50">
                    <SelectItem value="ALL">Semua Tipe Event</SelectItem>
                    {EVENT_TYPE_OPTIONS.map((ev) => (
                      <SelectItem key={ev} value={ev}>
                        {ev}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => securityQuery.refetch()}
                  className="rounded-xl bg-input/40 border-border/50 shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${securityQuery.isFetching ? "animate-spin" : ""}`} />
                </Button>
              </div>

              {/* Security Table */}
              <div className="rounded-xl border border-border/40 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/40 hover:bg-transparent">
                      <TableHead className="text-xs">Waktu</TableHead>
                      <TableHead className="text-xs">Severity</TableHead>
                      <TableHead className="text-xs">Event Type</TableHead>
                      <TableHead className="text-xs">Endpoint</TableHead>
                      <TableHead className="text-xs">Pengguna / IP</TableHead>
                      <TableHead className="text-xs">Detail / Alasan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {securityQuery.isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i} className="border-border/30">
                          <TableCell colSpan={6}>
                            <Skeleton className="h-9 w-full bg-white/5" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : securityLogs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                          Belum ada insiden keamanan yang tercatat.
                        </TableCell>
                      </TableRow>
                    ) : (
                      securityLogs.map((log) => (
                        <TableRow key={log.log_id} className="border-border/30">
                          <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                            {formatDateTime(log.created_at)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={`${
                                SEVERITY_BADGES[log.severity] || SEVERITY_BADGES.MEDIUM
                              } border text-[10px]`}
                            >
                              {log.severity}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-foreground whitespace-nowrap">
                            {log.event_type}
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-cyan-300">
                            <span className="text-amber-400 font-semibold mr-1">
                              {log.status_code || "-"}
                            </span>
                            {log.method} {log.endpoint}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs text-foreground">
                              {log.user?.name || "Anonim"}
                            </div>
                            <div className="text-[10px] text-muted-foreground font-mono">
                              {log.ip_address || "-"}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-sm">
                            {log.reason}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                <span>
                  Halaman {securityMeta.page} dari {securityMeta.totalPages} ({securityMeta.total} event)
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={secPage <= 1}
                    onClick={() => setSecPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg bg-input/40 border-border/50 text-xs cursor-pointer"
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={secPage >= securityMeta.totalPages}
                    onClick={() => setSecPage((p) => p + 1)}
                    className="rounded-lg bg-input/40 border-border/50 text-xs cursor-pointer"
                  >
                    Selanjutnya
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
