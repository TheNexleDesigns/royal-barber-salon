"use server";

import { z } from "zod";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getUnpaidAppointments() {
  await requireStaff();
  return prisma.appointment.findMany({
    where: { status: "COMPLETED", payment: null },
    orderBy: { startTime: "desc" },
    take: 25,
    select: {
      id: true,
      startTime: true,
      customer: { select: { user: { select: { fullName: true } } } },
      service: { select: { name: true, price: true } },
    },
  }).then((rows) => rows.map((r) => ({ ...r, service: { ...r.service, price: r.service.price.toString() } })));
}

export async function getRecentPayments() {
  await requireStaff();
  return prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 25,
    select: {
      id: true,
      amount: true,
      method: true,
      status: true,
      receiptNumber: true,
      paidAt: true,
      customer: { select: { user: { select: { fullName: true } } } },
    },
  }).then((rows) => rows.map((r) => ({ ...r, amount: r.amount.toString() })));
}

const RecordPaymentSchema = z.object({
  appointmentId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  method: z.enum(["CASH", "CARD", "DEPOSIT", "ONLINE"]),
});

export async function recordPayment(input: unknown) {
  await requireStaff();
  const parsed = RecordPaymentSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid payment details." };

  const { appointmentId, amount, method } = parsed.data;
  const appointment = await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId } });

  const payment = await prisma.payment.create({
    data: {
      appointmentId,
      customerId: appointment.customerId,
      amount,
      method,
      status: "PAID",
      paidAt: new Date(),
      receiptNumber: `RBS-${nanoid(8).toUpperCase()}`,
    },
  });

  return { success: true, receiptNumber: payment.receiptNumber };
}

export async function refundPayment(paymentId: string) {
  await requireStaff();
  await prisma.payment.update({ where: { id: paymentId }, data: { status: "REFUNDED" } });
  return { success: true };
}
