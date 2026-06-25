import { prisma } from "@/lib/prisma";

export async function getActiveServices() {
  return prisma.service.findMany({
    where: { isActive: true },
    orderBy: { category: "asc" },
  });
}

export async function getGalleryPreview(limit = 6) {
  return prisma.galleryPhoto.findMany({
    orderBy: { order: "asc" },
    take: limit,
  });
}

export async function getApprovedReviews(limit?: number) {
  return prisma.review.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { customer: { include: { user: true } } },
  });
}

export async function getActiveAnnouncements() {
  return prisma.announcement.findMany({
    where: { isActive: true },
    orderBy: { startsAt: "desc" },
  });
}
