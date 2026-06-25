"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getAnnouncements() {
  await requireStaff();
  return prisma.announcement.findMany({ orderBy: { startsAt: "desc" } });
}

const AnnouncementSchema = z.object({
  title: z.string().min(1),
  message: z.string().min(1),
  type: z.enum(["promotion", "holiday_hours", "closure", "general"]),
});

export async function createAnnouncement(formData: FormData) {
  const parsed = AnnouncementSchema.safeParse({
    title: formData.get("title"),
    message: formData.get("message"),
    type: formData.get("type"),
  });
  if (!parsed.success) return { error: "Please fill in all fields." };

  await requireStaff();
  await prisma.announcement.create({ data: parsed.data });
  return { success: true };
}

export async function toggleAnnouncement(id: string, isActive: boolean) {
  await requireStaff();
  await prisma.announcement.update({ where: { id }, data: { isActive } });
  return { success: true };
}

export async function deleteAnnouncement(id: string) {
  await requireStaff();
  await prisma.announcement.delete({ where: { id } });
  return { success: true };
}
