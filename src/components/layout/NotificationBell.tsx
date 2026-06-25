"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { getMyNotifications, markNotificationRead, markAllNotificationsRead } from "./notification-actions";

type Notification = { id: string; title: string; message: string; isRead: boolean; createdAt: string };

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [, startTransition] = useTransition();

  function refresh() {
    getMyNotifications().then((res) => {
      setNotifications(res.notifications as unknown as Notification[]);
      setUnreadCount(res.unreadCount);
    });
  }

  useEffect(() => {
    refresh();

    const supabase = createClient();
    let channelCleanup: (() => void) | undefined;

    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const channel = supabase
        .channel(`notifications:${data.user.id}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "Notification", filter: `userId=eq.${data.user.id}` },
          () => refresh()
        )
        .subscribe();

      channelCleanup = () => {
        supabase.removeChannel(channel);
      };
    });

    // Fallback polling in case the Realtime publication isn't enabled yet
    // for the Notification table (see SETUP.md) — harmless if it is.
    const interval = setInterval(refresh, 60000);

    return () => {
      clearInterval(interval);
      channelCleanup?.();
    };
  }, []);

  function handleOpen() {
    setOpen((v) => !v);
  }

  function readOne(id: string) {
    startTransition(async () => {
      await markNotificationRead(id);
      refresh();
    });
  }

  function readAll() {
    startTransition(async () => {
      await markAllNotificationsRead();
      refresh();
    });
  }

  return (
    <div className="relative">
      <button onClick={handleOpen} className="relative rounded-full p-2 text-neutral-300 hover:text-brand-teal" aria-label="Notifications">
        🔔
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-teal text-[10px] text-black">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl2 border border-white/10 bg-black/95 p-3 shadow-teal backdrop-blur-md">
          <div className="flex items-center justify-between px-1 pb-2">
            <p className="text-sm font-medium text-white">Notifications</p>
            {unreadCount > 0 && (
              <button onClick={readAll} className="text-xs text-brand-teal hover:underline">
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-1 py-3 text-sm text-neutral-500">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => readOne(n.id)}
                  className={`block w-full rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-white/5 ${
                    n.isRead ? "text-neutral-500" : "text-white"
                  }`}
                >
                  <p className="font-medium">{n.title}</p>
                  <p className="mt-0.5 text-xs text-neutral-400">{n.message}</p>
                  <p className="mt-1 text-[10px] text-neutral-600">{format(new Date(n.createdAt), "MMM d, h:mm a")}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
