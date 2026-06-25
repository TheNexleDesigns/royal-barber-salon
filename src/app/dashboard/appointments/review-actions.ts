"use server";

import { z } from "zod";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export async function submitReview(formData: FormData) {
  const parsed = ReviewSchema.safeParse({
    rating: formData.get("rating"),
    comment: formData.get("comment"),
  });
  if (!parsed.success) return { error: "Please select a rating." };

  const customer = await requireCustomer();
  await prisma.review.create({
    data: { customerId: customer.id, rating: parsed.data.rating, comment: parsed.data.comment },
  });

  return { success: true };
}
