"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function searchCustomers(query: string) {
  await requireStaff();
  if (!query.trim()) {
    const customers = await prisma.customer.findMany({
      take: 25,
      orderBy: { registrationDate: "desc" },
      select: customerSelect,
    });
    return customers;
  }

  return prisma.customer.findMany({
    where: {
      user: {
        OR: [
          { fullName: { contains: query, mode: "insensitive" } },
          { phone: { contains: query } },
          { username: { contains: query, mode: "insensitive" } },
        ],
      },
    },
    take: 25,
    select: customerSelect,
  });
}

const customerSelect = {
  id: true,
  userId: true,
  totalVisits: true,
  loyaltyPoints: true,
  membershipLevel: true,
  noShowCount: true,
  ownerNotes: true,
  user: { select: { fullName: true, phone: true, username: true, isBanned: true, isRestricted: true } },
} as const;

export async function updateCustomerNotes(customerId: string, notes: string) {
  await requireStaff();
  await prisma.customer.update({ where: { id: customerId }, data: { ownerNotes: notes } });
  return { success: true };
}

export async function setCustomerRestriction(userId: string, field: "isBanned" | "isRestricted", value: boolean) {
  const staff = await requireStaff();
  await prisma.user.update({ where: { id: userId }, data: { [field]: value } });
  await prisma.auditLog.create({
    data: { userId: staff.id, action: `CUSTOMER_${field.toUpperCase()}_${value}`, entity: "User", entityId: userId },
  });
  return { success: true };
}

export async function setMembershipLevel(customerId: string, level: string) {
  const staff = await requireStaff();
  await prisma.customer.update({ where: { id: customerId }, data: { membershipLevel: level as never } });
  await prisma.auditLog.create({
    data: { userId: staff.id, action: "MEMBERSHIP_LEVEL_CHANGED", entity: "Customer", entityId: customerId, metadata: { level } },
  });
  return { success: true };
}
