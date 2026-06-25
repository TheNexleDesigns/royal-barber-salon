"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getLocations() {
  await requireStaff();
  return prisma.location.findMany({ orderBy: { isPrimary: "desc" } });
}

const LocationSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  phone: z.string().min(7),
  openTime: z.string(),
  closeTime: z.string(),
});

export async function addLocation(formData: FormData) {
  const parsed = LocationSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address"),
    phone: formData.get("phone"),
    openTime: formData.get("openTime"),
    closeTime: formData.get("closeTime"),
  });
  if (!parsed.success) return { error: "Please check the location details." };

  await requireStaff();
  await prisma.location.create({ data: { ...parsed.data, isPrimary: false } });
  return { success: true };
}

export async function setPrimaryLocation(id: string) {
  await requireStaff();
  await prisma.$transaction([
    prisma.location.updateMany({ data: { isPrimary: false }, where: {} }),
    prisma.location.update({ where: { id }, data: { isPrimary: true } }),
  ]);
  return { success: true };
}

export async function toggleLocationActive(id: string, isActive: boolean) {
  await requireStaff();
  await prisma.location.update({ where: { id }, data: { isActive } });
  return { success: true };
}
