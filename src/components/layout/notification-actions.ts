"use server";

import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export async function getMyNotifications() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { notifications: [], unreadCount: 0 };

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: data.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.notification.count({ where: { userId: data.user.id, isRead: false } }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationRead(id: string) {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Not signed in." };

  await prisma.notification.updateMany({
    where: { id, userId: data.user.id },
    data: { isRead: true },
  });
  return { success: true };
}

export async function markAllNotificationsRead() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Not signed in." };

  await prisma.notification.updateMany({ where: { userId: data.user.id, isRead: false }, data: { isRead: true } });
  return { success: true };
}
