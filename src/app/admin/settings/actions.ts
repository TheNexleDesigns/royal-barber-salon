"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getSettingsData() {
  await requireStaff();
  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });
  const [hoursOverrides, blockedDates, closureSetting] = await Promise.all([
    prisma.businessHours.findMany({ where: { locationId: location.id }, orderBy: { dayOfWeek: "asc" } }),
    prisma.blockedDate.findMany({ where: { locationId: location.id }, orderBy: { date: "asc" } }),
    prisma.setting.findUnique({ where: { key: "shop_closed" } }),
  ]);

  return {
    location: { id: location.id, name: location.name, openTime: location.openTime, closeTime: location.closeTime },
    hoursOverrides,
    blockedDates,
    isClosed: Boolean((closureSetting?.value as { closed?: boolean } | undefined)?.closed),
  };
}

const HoursSchema = z.object({ openTime: z.string(), closeTime: z.string() });

export async function updateDefaultHours(formData: FormData) {
  const parsed = HoursSchema.safeParse({ openTime: formData.get("openTime"), closeTime: formData.get("closeTime") });
  if (!parsed.success) return { error: "Invalid hours." };

  await requireStaff();
  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });
  await prisma.location.update({ where: { id: location.id }, data: parsed.data });
  return { success: true };
}

const BlockedDateSchema = z.object({ date: z.coerce.date(), reason: z.string().optional() });

export async function addBlockedDate(formData: FormData) {
  const parsed = BlockedDateSchema.safeParse({ date: formData.get("date"), reason: formData.get("reason") });
  if (!parsed.success) return { error: "Invalid date." };

  await requireStaff();
  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });
  await prisma.blockedDate.create({ data: { ...parsed.data, locationId: location.id } });
  return { success: true };
}

export async function removeBlockedDate(id: string) {
  await requireStaff();
  await prisma.blockedDate.delete({ where: { id } });
  return { success: true };
}

export async function setEmergencyClosure(closed: boolean) {
  await requireStaff();
  await prisma.setting.upsert({
    where: { key: "shop_closed" },
    update: { value: { closed } },
    create: { key: "shop_closed", value: { closed } },
  });
  return { success: true };
}
