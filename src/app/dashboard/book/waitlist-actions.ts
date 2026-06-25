"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { assertSlotIsBookable, type ExistingAppointment } from "@/lib/booking-engine";
import { startOfDay, endOfDay } from "date-fns";

export async function getMyWaitlistEntries() {
  const customer = await requireCustomer();
  return prisma.waitlistEntry.findMany({
    where: { customerId: customer.id, status: { in: ["WAITING", "OFFERED"] } },
    orderBy: { createdAt: "desc" },
    include: { service: { select: { name: true } } },
  });
}

const JoinSchema = z.object({
  serviceId: z.string().uuid(),
  preferredDate: z.coerce.date(),
});

export async function joinWaitlist(input: unknown) {
  const parsed = JoinSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };

  const customer = await requireCustomer();
  const existing = await prisma.waitlistEntry.findFirst({
    where: { customerId: customer.id, serviceId: parsed.data.serviceId, status: "WAITING" },
  });
  if (existing) return { error: "You're already on the waitlist for this service." };

  await prisma.waitlistEntry.create({
    data: { customerId: customer.id, serviceId: parsed.data.serviceId, preferredDate: parsed.data.preferredDate },
  });
  return { success: true };
}

export async function acceptWaitlistOffer(entryId: string) {
  const customer = await requireCustomer();
  const entry = await prisma.waitlistEntry.findUnique({ where: { id: entryId }, include: { service: true } });

  if (!entry || entry.customerId !== customer.id) return { error: "Waitlist entry not found." };
  if (entry.status !== "OFFERED" || !entry.offeredSlot) return { error: "This offer is no longer available." };
  if (entry.offerExpiresAt && entry.offerExpiresAt < new Date()) {
    return { error: "This offer has expired." };
  }

  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });
  const dayAppointments = await prisma.appointment.findMany({
    where: {
      locationId: location.id,
      startTime: { gte: startOfDay(entry.offeredSlot), lte: endOfDay(entry.offeredSlot) },
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startTime: true, endTime: true, barberId: true },
  });
  const existingAppointments: ExistingAppointment[] = dayAppointments;

  try {
    const { endTime } = assertSlotIsBookable({
      startTime: entry.offeredSlot,
      durationMin: entry.service.durationMin,
      hours: { openTime: location.openTime, closeTime: location.closeTime },
      existingAppointments,
    });

    await prisma.$transaction([
      prisma.appointment.create({
        data: {
          customerId: customer.id,
          locationId: location.id,
          serviceId: entry.serviceId,
          startTime: entry.offeredSlot,
          endTime,
          status: "CONFIRMED",
        },
      }),
      prisma.waitlistEntry.update({ where: { id: entry.id }, data: { status: "ACCEPTED" } }),
    ]);

    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "That slot was just taken — staying on the waitlist." };
  }
}

export async function leaveWaitlist(entryId: string) {
  const customer = await requireCustomer();
  await prisma.waitlistEntry.updateMany({
    where: { id: entryId, customerId: customer.id },
    data: { status: "CANCELLED" },
  });
  return { success: true };
}
