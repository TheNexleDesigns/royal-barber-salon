"use server";

import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getAllReviews() {
  await requireStaff();
  return prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      rating: true,
      comment: true,
      status: true,
      createdAt: true,
      customer: { select: { user: { select: { fullName: true } } } },
    },
  });
}

export async function setReviewStatus(id: string, status: "APPROVED" | "HIDDEN") {
  await requireStaff();
  await prisma.review.update({ where: { id }, data: { status } });
  return { success: true };
}

export async function deleteReview(id: string) {
  await requireStaff();
  await prisma.review.delete({ where: { id } });
  return { success: true };
}
