"use server";

import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function globalSearch(query: string) {
  await requireStaff();
  if (!query.trim() || query.trim().length < 2) {
    return { customers: [], appointments: [], payments: [], services: [], reviews: [], inventory: [] };
  }
  const q = query.trim();

  const [customers, appointments, payments, services, reviews, inventory] = await Promise.all([
    prisma.customer.findMany({
      where: {
        OR: [
          { user: { fullName: { contains: q, mode: "insensitive" } } },
          { user: { phone: { contains: q } } },
          { ownerNotes: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 10,
      select: { id: true, user: { select: { fullName: true, phone: true } } },
    }),
    prisma.appointment.findMany({
      where: { customer: { user: { fullName: { contains: q, mode: "insensitive" } } } },
      take: 10,
      select: { id: true, startTime: true, status: true, customer: { select: { user: { select: { fullName: true } } } }, service: { select: { name: true } } },
    }),
    prisma.payment.findMany({
      where: { receiptNumber: { contains: q, mode: "insensitive" } },
      take: 10,
      select: { id: true, receiptNumber: true, amount: true, status: true },
    }).then((rows) => rows.map((r) => ({ ...r, amount: r.amount.toString() }))),
    prisma.service.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 10,
      select: { id: true, name: true, category: true },
    }),
    prisma.review.findMany({
      where: { comment: { contains: q, mode: "insensitive" } },
      take: 10,
      select: { id: true, comment: true, rating: true },
    }),
    prisma.inventoryItem.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 10,
      select: { id: true, name: true, quantity: true },
    }),
  ]);

  return { customers, appointments, payments, services, reviews, inventory };
}
