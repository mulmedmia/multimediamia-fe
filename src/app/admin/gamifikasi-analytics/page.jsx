"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Users,
  Target,
  Gem,
  Zap,
  ShoppingBag,
  RefreshCw,
  FileSpreadsheet,
  TrendingUp,
  Award,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { useAuthContext } from "@/providers/AuthProvider";
import { useAdminCategories } from "@/hooks/admin-use-categories";
import { useAdminGamificationAnalytics } from "@/hooks/admin-use-analytics";
import { exportToExcel } from "@/lib/export-excel";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

const STATUS_BADGE = {
  ACTIVE: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  EXPIRED: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  DRAFT: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  ARCHIVED: "bg-purple-500/15 text-purple-300 border-purple-500/30",
};

function shortLabel(text, maxLen = 18) {
  if (!text) return "-";
  return text.length > maxLen ? `${text.slice(0, maxLen)}…` : text;
}

export default function AdminGamifikasiAnalyticsPage() {
  const { user } = useAuthContext();
  const [categoryId, setCategoryId] = useState("ALL");
  const [days, setDays] = useState("all");
  const [isExporting, setIsExporting] = useState(false);

  const { data: categoriesData } = useAdminCategories({ limit: 100 });
  const categories = categoriesData?.categories || [];

  const { data, isLoading, isFetching, refetch } = useAdminGamificationAnalytics({
    category_id: categoryId,
    days,
  });

  const kpi = data?.kpi || {};
  const missions = data?.missions_breakdown || [];
  const timeline = data?.daily_timeline || [];
  const categoryBreakdown = data?.category_breakdown || [];
  const topProducts = data?.top_products || [];

  const missionChartData = missions.slice(0, 10).map((m) => ({
    name: shortLabel(m.title, 20),
    fullTitle: m.title,
    Disetujui: m.approved_count,
    Menunggu: m.pending_count,
    Ditolak: m.rejected_count,
    completionRate: m.completion_rate_pct,
  }));

  const categoryChartData = categoryBreakdown.map((c) => ({
    name: shortLabel(c.category_name, 16),
    "Total XP": c.total_xp,
    "Rata-rata XP": c.avg_xp,
    "Tim Aktif": c.active_teams,
  }));

  const handleExportReport = async () => {
    try {
      setIsExporting(true);
      const rows = missions.map((m, idx) => ({
        no: idx + 1,
        judul: m.title,
        kategori: m.category_name,
        status: m.status,
        total_sub: m.total_submissions,
        approved: m.approved_count,
        pending: m.pending_count,
        rejected: m.rejected_count,
        completion: `${m.completion_rate_pct}% (${m.unique_teams}/${m.eligible_teams})`,
        avg_xp: m.avg_awarded_xp,
        avg_diamond: m.avg_awarded_diamond,
      }));

      await exportToExcel({
        pageTitle: "ANALISIS PERFORMA MISI & GAMIFIKASI MIA 2026",
        accountName: user?.name || "Admin",
        fileName: `analytics_performa_misi_${new Date().toISOString().slice(0, 10)}`,
        columns: [
          { header: "No", key: "no", width: 6, align: "center" },
          { header: "Judul Misi", key: "judul", width: 32 },
          { header: "Kategori", key: "kategori", width: 20 },
          { header: "Status", key: "status", width: 12, align: "center" },
          { header: "Total Submit", key: "total_sub", width: 14, align: "center" },
          { header: "Disetujui", key: "approved", width: 12, align: "center" },
          { header: "Pending", key: "pending", width: 12, align: "center" },
          { header: "Ditolak", key: "rejected", width: 12, align: "center" },
          { header: "Completion Rate", key: "completion", width: 22, align: "center" },
          { header: "Rata-rata XP", key: "avg_xp", width: 14, align: "center" },
          { header: "Rata-rata Diamond", key: "avg_diamond", width: 18, align: "center" },
        ],
        data: rows,
      });
      toast.success("Laporan Analisis Performa Misi berhasil diunduh (.xlsx)");
    } catch {
      toast.error("Gagal mengekspor laporan analytics");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight flex items-center gap-2.5">
            <BarChart3 className="h-7 w-7 text-amber-400" />
            <span>Analisis Performa Misi & Gamifikasi</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visualisasi tingkat partisipasi misi, efektivitas reward, tren harian, dan perputaran Diamond.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-44 bg-input/40 border-border/50 rounded-xl text-xs">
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

          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-36 bg-input/40 border-border/50 rounded-xl text-xs">
              <SelectValue placeholder="Rentang Waktu" />
            </SelectTrigger>
            <SelectContent className="bg-[#0F121A] border-border/50">
              <SelectItem value="all">Semua Waktu</SelectItem>
              <SelectItem value="7">7 Hari Terakhir</SelectItem>
              <SelectItem value="30">30 Hari Terakhir</SelectItem>
              <SelectItem value="90">90 Hari Terakhir</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            className="rounded-xl bg-input/40 border-border/50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isExporting || missions.length === 0}
            onClick={handleExportReport}
            className="rounded-xl bg-input/40 border-border/50 text-xs cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 mr-1.5 text-emerald-400" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl bg-white/5" />
          ))
        ) : (
          <>
            <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground font-medium">Tim Aktif Gamifikasi</span>
                  <div className="h-8 w-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
                    <Users className="h-4 w-4 text-blue-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {(kpi.active_gamification_teams ?? 0).toLocaleString("id-ID")}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}/ {(kpi.total_verified_teams ?? 0).toLocaleString("id-ID")} tim
                  </span>
                </div>
                <p className="text-xs text-emerald-400 font-medium">
                  Engagement Rate: {kpi.engagement_rate_pct ?? 0}%
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground font-medium">Performa Misi</span>
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                    <Target className="h-4 w-4 text-emerald-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {(kpi.total_submissions ?? 0).toLocaleString("id-ID")}
                  <span className="text-sm font-normal text-muted-foreground"> submit</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Approval: <span className="text-emerald-400 font-semibold">{kpi.approval_rate_pct ?? 0}%</span>
                  {" • "}Avg Partisipasi: <span className="text-amber-400 font-semibold">{kpi.avg_participation_rate_pct ?? 0}%</span>
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground font-medium">XP & Diamond Beredar</span>
                  <div className="h-8 w-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                    <Zap className="h-4 w-4 text-amber-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-amber-400">
                  {(kpi.total_xp_circulating ?? 0).toLocaleString("id-ID")} <span className="text-sm">XP</span>
                </div>
                <p className="text-xs text-cyan-400 flex items-center gap-1">
                  <Gem className="h-3.5 w-3.5" />
                  Saldo Diamond: {(kpi.total_diamond_circulating ?? 0).toLocaleString("id-ID")}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground font-medium">Transaksi Redeem</span>
                  <div className="h-8 w-8 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                    <ShoppingBag className="h-4 w-4 text-rose-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {(kpi.total_redemptions ?? 0).toLocaleString("id-ID")}
                  <span className="text-sm font-normal text-muted-foreground"> klaim</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Diamond Ditukar:{" "}
                  <span className="text-rose-400 font-semibold">
                    {(kpi.total_diamond_redeemed ?? 0).toLocaleString("id-ID")}
                  </span>{" "}
                  ({kpi.redemption_velocity_pct ?? 0}%)
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Stacked BarChart: Performa per Misi */}
        <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4 text-amber-400" />
              Performa Pengumpulan per Misi
            </CardTitle>
            <CardDescription className="text-xs">
              Distribusi status Disetujui, Menunggu, dan Ditolak pada 10 misi terbaru.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            {isLoading ? (
              <Skeleton className="h-full w-full bg-white/5 rounded-xl" />
            ) : missionChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Belum ada data misi untuk divisualisasikan.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={missionChartData} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0A0D14",
                      borderColor: "rgba(255,255,255,0.12)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="Disetujui" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Menunggu" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="Ditolak" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* AreaChart: Tren Aktivitas Harian */}
        <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-cyan-400" />
              Tren Aktivitas Harian
            </CardTitle>
            <CardDescription className="text-xs">
              Pergerakan harian jumlah pengumpulan misi, persetujuan, dan transaksi redeem.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            {isLoading ? (
              <Skeleton className="h-full w-full bg-white/5 rounded-xl" />
            ) : timeline.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Belum ada riwayat aktivitas harian pada rentang waktu ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0A0D14",
                      borderColor: "rgba(255,255,255,0.12)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area
                    type="monotone"
                    dataKey="submissions"
                    name="Submit Misi"
                    stroke="#f59e0b"
                    fill="#f59e0b"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="approvals"
                    name="Misi Disetujui"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="redemptions"
                    name="Redeem Hadiah"
                    stroke="#06b6d4"
                    fill="#06b6d4"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2: Category Comparison & Top Products */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" />
              Perbandingan XP per Kategori Lomba
            </CardTitle>
            <CardDescription className="text-xs">
              Akumulasi total XP dan rata-rata XP tim terverifikasi tiap cabang lomba.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            {isLoading ? (
              <Skeleton className="h-full w-full bg-white/5 rounded-xl" />
            ) : categoryChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Belum ada data kategori.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 12, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0A0D14",
                      borderColor: "rgba(255,255,255,0.12)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="Total XP" fill="#ff5722" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Rata-rata XP" fill="#fbbf24" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Top Redeemed Products */}
        <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-rose-400" />
              Top Hadiah Paling Banyak Ditukar
            </CardTitle>
            <CardDescription className="text-xs">
              Produk reward dengan jumlah penukaran tertinggi sepanjang periode.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            {isLoading ? (
              <Skeleton className="h-64 w-full bg-white/5 rounded-xl" />
            ) : topProducts.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-muted-foreground">
                Belum ada transaksi redeem hadiah.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-68 overflow-y-auto pr-1">
                {topProducts.map((p, idx) => (
                  <div
                    key={p.product_id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-border/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-7 w-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{p.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {p.category_name} • Sisa Stok:{" "}
                          {p.is_unlimited_stock ? "Unlimited" : p.remaining_stock}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-foreground">
                        {p.total_quantity} item ({p.redemption_count}x)
                      </p>
                      <p className="text-[11px] text-cyan-400">
                        {p.total_diamond_spent.toLocaleString("id-ID")} Diamond
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Mission Performance Table */}
      <Card className="bg-[#0F121A]/90 border border-border/50 rounded-2xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Rincian Performa Seluruh Misi</CardTitle>
          <CardDescription className="text-xs">
            Completion rate dihitung dari tim yang disetujui dibagi jumlah tim terverifikasi yang berhak mengikuti misi.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="rounded-xl border border-border/40 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/40 hover:bg-transparent">
                  <TableHead className="text-xs">Misi & Kategori</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-center">Disetujui</TableHead>
                  <TableHead className="text-xs text-center">Pending</TableHead>
                  <TableHead className="text-xs text-center">Ditolak</TableHead>
                  <TableHead className="text-xs text-center">Completion Rate</TableHead>
                  <TableHead className="text-xs text-right">Rata-rata Reward</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i} className="border-border/30">
                      <TableCell colSpan={7}>
                        <Skeleton className="h-9 w-full bg-white/5" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : missions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-sm text-muted-foreground">
                      Belum ada misi harian yang tercatat.
                    </TableCell>
                  </TableRow>
                ) : (
                  missions.map((m) => (
                    <TableRow key={m.mission_id} className="border-border/30">
                      <TableCell>
                        <div className="text-xs font-semibold text-foreground">{m.title}</div>
                        <div className="text-[11px] text-muted-foreground">{m.category_name}</div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`${
                            STATUS_BADGE[m.status] || STATUS_BADGE.EXPIRED
                          } border text-[10px]`}
                        >
                          {m.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center text-xs font-bold text-emerald-400">
                        {m.approved_count}
                      </TableCell>
                      <TableCell className="text-center text-xs font-bold text-amber-400">
                        {m.pending_count}
                      </TableCell>
                      <TableCell className="text-center text-xs font-bold text-rose-400">
                        {m.rejected_count}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="text-xs font-semibold text-foreground">
                          {m.completion_rate_pct}%
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {m.unique_teams} / {m.eligible_teams} tim
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-xs whitespace-nowrap">
                        <span className="text-amber-400 font-semibold">{m.avg_awarded_xp} XP</span>
                        {" • "}
                        <span className="text-cyan-400 font-semibold">{m.avg_awarded_diamond} 💎</span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
