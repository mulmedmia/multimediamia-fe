"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { toast } from "sonner";
import {
  getMyNotifications,
  getNotificationStreamUrl,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/services/notification.service";

/**
 * Hook real-time notifikasi peserta menggunakan fetch SSE stream (Authorization: Bearer header,
 * bukan query string agar token tidak bocor ke access log) + sinkronisasi React Query.
 */
export function useNotifications(enabled = false) {
  const qc = useQueryClient();
  const router = useRouter();
  const [isStreamConnected, setIsStreamConnected] = useState(false);
  const reconnectAttemptRef = useRef(0);

  const query = useQuery({
    queryKey: ["user-notifications"],
    queryFn: () => getMyNotifications({ limit: 25 }),
    enabled,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["user-notifications"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["user-notifications"] });
      toast.success("Semua notifikasi ditandai sudah dibaca");
    },
  });

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setIsStreamConnected(false);
      return;
    }

    const token = Cookies.get("authToken");
    if (!token) return;

    let cancelled = false;
    let controller = null;
    let retryTimer = null;

    const handleIncomingEvent = (eventName, rawData) => {
      if (eventName === "connected") {
        setIsStreamConnected(true);
        reconnectAttemptRef.current = 0;
        return;
      }

      if (eventName === "mission:new" || eventName === "mission:reviewed") {
        try {
          const payload = JSON.parse(rawData);
          qc.invalidateQueries({ queryKey: ["user-notifications"] });
          qc.invalidateQueries({ queryKey: ["user-missions"] });
          qc.invalidateQueries({ queryKey: ["my-registrations"] });

          const actionUrl = payload.action_url || "/misi-harian";
          if (payload.type === "MISSION_REJECTED") {
            toast.warning(payload.title || "Update Misi Harian", {
              description: payload.message,
              duration: 7000,
              action: {
                label: "Lihat Misi",
                onClick: () => router.push(actionUrl),
              },
            });
          } else {
            toast.success(payload.title || "Misi Baru Tersedia!", {
              description: payload.message,
              duration: 7000,
              action: {
                label: "Kerjakan",
                onClick: () => router.push(actionUrl),
              },
            });
          }
        } catch {
          // Ignore malformed SSE chunk
        }
      }
    };

    const connect = async () => {
      if (cancelled) return;
      controller = new AbortController();

      try {
        const res = await fetch(getNotificationStreamUrl(), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "text/event-stream",
          },
          signal: controller.signal,
          cache: "no-store",
        });

        if (!res.ok || !res.body) {
          throw new Error(`SSE HTTP ${res.status}`);
        }

        setIsStreamConnected(true);
        reconnectAttemptRef.current = 0;

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() || "";

          for (const frame of frames) {
            if (!frame.trim() || frame.startsWith(":")) continue;
            let eventName = "message";
            const dataLines = [];
            for (const line of frame.split("\n")) {
              if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trim());
              }
            }
            if (dataLines.length > 0) {
              handleIncomingEvent(eventName, dataLines.join("\n"));
            }
          }
        }
      } catch (err) {
        if (cancelled || err?.name === "AbortError") return;
      } finally {
        setIsStreamConnected(false);
        if (!cancelled) {
          const attempt = Math.min(reconnectAttemptRef.current + 1, 5);
          reconnectAttemptRef.current = attempt;
          const delayMs = Math.min(30000, 2000 * Math.pow(2, attempt - 1));
          retryTimer = setTimeout(connect, delayMs);
        }
      }
    };

    connect();

    return () => {
      cancelled = true;
      setIsStreamConnected(false);
      if (retryTimer) clearTimeout(retryTimer);
      if (controller) controller.abort();
    };
  }, [enabled, qc, router]);

  return {
    notifications: query.data?.notifications || [],
    unreadCount: query.data?.unread_count || 0,
    isLoading: query.isLoading,
    isStreamConnected,
    markAsRead: markReadMutation.mutate,
    markAllAsRead: markAllReadMutation.mutate,
    isMarkingAll: markAllReadMutation.isPending,
    refetch: query.refetch,
  };
}
