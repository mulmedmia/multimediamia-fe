"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  Radio,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/hooks/use-notifications";

function formatRelativeTime(dateString) {
  if (!dateString) return "";
  try {
    const diffMs = Date.now() - new Date(dateString).getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Baru saja";
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} jam lalu`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay} hari lalu`;
    return new Date(dateString).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return "";
  }
}

export function NotificationBell({ enabled = true }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    isLoading,
    isStreamConnected,
    markAsRead,
    markAllAsRead,
    isMarkingAll,
  } = useNotifications(enabled);

  if (!enabled) return null;

  const handleItemClick = (notif) => {
    if (!notif.is_read) {
      markAsRead(notif.notification_id);
    }
    setOpen(false);
    router.push(notif.action_url || "/misi-harian");
  };

  const renderIcon = (type) => {
    if (type === "MISSION_APPROVED") {
      return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />;
    }
    if (type === "MISSION_REJECTED") {
      return <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />;
    }
    return <Sparkles className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Notifikasi Misi"
          className="relative flex items-center justify-center h-9 w-9 rounded-full bg-input/40 border border-border/50 hover:bg-input text-foreground transition-all cursor-pointer"
        >
          <Bell className="h-4 w-4 text-amber-400" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E01C20] text-white text-[10px] font-bold flex items-center justify-center shadow-md shadow-red-900/50 animate-pulse">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 sm:w-96 p-0 bg-[#0A0D14] border border-white/10 text-[#FFF9F5] rounded-2xl shadow-2xl z-50 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#0F121A]">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#FFF9F5]">
              Notifikasi Misi
            </span>
            <span
              title={isStreamConnected ? "Terhubung real-time (SSE)" : "Menghubungkan..."}
              className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border ${
                isStreamConnected
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  : "bg-slate-500/15 text-slate-400 border-slate-500/30"
              }`}
            >
              <Radio className="h-2.5 w-2.5" />
              {isStreamConnected ? "Live" : "Sync"}
            </span>
          </div>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isMarkingAll}
              onClick={() => markAllAsRead()}
              className="h-7 px-2 text-xs text-amber-400 hover:text-amber-300 hover:bg-white/5 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5 mr-1" />
              Tandai dibaca
            </Button>
          )}
        </div>

        {/* Body */}
        <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
          {isLoading ? (
            <div className="p-6 text-center text-xs text-[#AAB1BD]">
              Memuat notifikasi...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-6 text-center space-y-1.5">
              <Bell className="h-6 w-6 text-muted-foreground mx-auto opacity-50" />
              <p className="text-xs text-[#AAB1BD]">
                Belum ada notifikasi misi terbaru.
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif.notification_id}
                type="button"
                onClick={() => handleItemClick(notif)}
                className={`w-full text-left px-4 py-3 transition-colors hover:bg-white/5 cursor-pointer flex items-start gap-3 ${
                  notif.is_read ? "opacity-70" : "bg-amber-500/[0.04]"
                }`}
              >
                {renderIcon(notif.type)}
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#FFF9F5] leading-snug">
                      {notif.title}
                    </p>
                    {!notif.is_read && (
                      <span className="h-2 w-2 rounded-full bg-[#E01C20] shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#AAB1BD] leading-relaxed line-clamp-2">
                    {notif.message}
                  </p>
                  <p className="text-[10px] text-slate-500 pt-0.5">
                    {formatRelativeTime(notif.created_at)}
                    {notif.category_name ? ` • ${notif.category_name}` : ""}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
