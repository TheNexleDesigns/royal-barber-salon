"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getAllGalleryPhotos() {
  await requireStaff();
  return prisma.galleryPhoto.findMany({ orderBy: { order: "asc" } });
}

const PhotoSchema = z.object({
  url: z.string().url(),
  category: z.string().optional(),
});

export async function addGalleryPhoto(formData: FormData) {
  const parsed = PhotoSchema.safeParse({ url: formData.get("url"), category: formData.get("category") });
  if (!parsed.success) return { error: "Enter a valid image URL." };

  await requireStaff();
  const count = await prisma.galleryPhoto.count();
  await prisma.galleryPhoto.create({ data: { ...parsed.data, order: count } });
  return { success: true };
}

export async function deleteGalleryPhoto(id: string) {
  await requireStaff();
  await prisma.galleryPhoto.delete({ where: { id } });
  return { success: true };
}

export async function reorderGalleryPhoto(id: string, direction: "up" | "down") {
  await requireStaff();
  const photos = await prisma.galleryPhoto.findMany({ orderBy: { order: "asc" } });
  const index = photos.findIndex((p) => p.id === id);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= photos.length) return { success: false };

  const a = photos[index];
  const b = photos[swapIndex];
  await prisma.$transaction([
    prisma.galleryPhoto.update({ where: { id: a.id }, data: { order: b.order } }),
    prisma.galleryPhoto.update({ where: { id: b.id }, data: { order: a.order } }),
  ]);
  return { success: true };
}
