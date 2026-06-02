import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Bell, CheckCheck } from "lucide-react";
import { notificationsApi } from "@/api/endpoints";
import { TOKEN_KEY } from "@/api/client";
import type { AppNotification } from "@/types/api";

function relativeTime(iso: string): string {
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return "";
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 60) return "vừa xong";
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

export function NotificationBell() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const seenRef = useRef<Set<number>>(new Set());
  const initRef = useRef(false);

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.list(),
    refetchInterval: 30000, // fallback chậm; realtime chính qua WebSocket
  });

  const items: AppNotification[] = data?.items ?? [];
  const unread = data?.unread_count ?? 0;

  // Toast khi có TB mới (bỏ qua lần load đầu để tránh spam).
  useEffect(() => {
    if (!data) return;
    if (!initRef.current) {
      items.forEach((n) => seenRef.current.add(n.id));
      initRef.current = true;
      return;
    }
    const fresh = items.filter((n) => !n.read && !seenRef.current.has(n.id));
    fresh.forEach((n) => toast(`🔔 ${n.title}`, { duration: 5000 }));
    items.forEach((n) => seenRef.current.add(n.id));
  }, [data, items]);

  // WebSocket: nhận push tức thì (chuông/toast bật ngay), reconnect tự động.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let attempts = 0;
    let closedByUs = false;

    const connect = () => {
      const scheme = window.location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(`${scheme}://${window.location.host}/api/ws?token=${encodeURIComponent(token)}`);
      socket.onopen = () => { attempts = 0; };
      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as { type?: string; data?: AppNotification };
          if (msg.type === "notification" && msg.data) {
            seenRef.current.add(msg.data.id); // tránh poll toast lại
            toast(`🔔 ${msg.data.title}`, { duration: 5000 });
            void qc.invalidateQueries({ queryKey: ["notifications"] });
            void qc.invalidateQueries({ queryKey: ["timesheets"] });
          } else if (msg.type === "service_changed") {
            // Dịch vụ thay đổi ở tab/người khác → tự cập nhật, không cần reload.
            void qc.invalidateQueries({ queryKey: ["admin-services"] });
            void qc.invalidateQueries({ queryKey: ["services"] });
          }
        } catch {
          /* bỏ qua message không hợp lệ */
        }
      };
      socket.onclose = () => {
        if (closedByUs) return;
        attempts += 1;
        const delay = Math.min(1000 * 2 ** attempts, 15000);
        reconnectTimer = window.setTimeout(connect, delay);
      };
      socket.onerror = () => socket?.close();
    };
    connect();

    return () => {
      closedByUs = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [qc]);

  // Đóng dropdown khi click ra ngoài.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const markRead = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const markAll = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const onItemClick = (n: AppNotification) => {
    if (!n.read) markRead.mutate(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 rounded-md text-ink-600 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700 transition-colors"
        aria-label="Thông báo"
        title="Thông báo"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-blush-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft-lg z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-cream-200 dark:border-plum-700">
            <span className="text-sm font-bold text-ink-900 dark:text-cream-100">Thông báo</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                className="inline-flex items-center gap-1 text-xs text-blush-600 dark:text-blush-300 hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-[60vh] overflow-y-auto divide-y divide-cream-200 dark:divide-plum-700">
            {items.length === 0 ? (
              <p className="py-10 text-center text-sm text-ink-500 dark:text-cream-200/60">Chưa có thông báo.</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onItemClick(n)}
                  className={`w-full text-left px-4 py-3 flex gap-3 transition-colors hover:bg-cream-50 dark:hover:bg-plum-700/40 ${
                    n.read ? "" : "bg-blush-50/50 dark:bg-blush-900/10"
                  }`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-blush-500"}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink-900 dark:text-cream-100">{n.title}</span>
                    <span className="block text-xs text-ink-600 dark:text-cream-200/70 truncate">{n.message}</span>
                    <span className="block text-[11px] text-ink-400 dark:text-cream-200/50 mt-0.5">{relativeTime(n.created_at)}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
