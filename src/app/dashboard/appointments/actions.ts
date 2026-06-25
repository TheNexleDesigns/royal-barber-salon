"use server";

import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { assertSlotIsBookable, type ExistingAppointment } from "@/lib/booking-engine";
import { startOfDay, endOfDay } from "date-fns";
import { offerSlotToWaitlist } from "@/lib/waitlist";

export async function getMyAppointments() {
  const customer = await requireCustomer();
  const selectFields = {
    id: true,
    startTime: true,
    status: true,
    service: { select: { name: true } },
    barber: { select: { user: { select: { fullName: true } } } },
  } as const;

  const [upcoming, history] = await Promise.all([
    prisma.appointment.findMany({
      where: { customerId: customer.id, status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN", "IN_SERVICE"] } },
      orderBy: { startTime: "asc" },
      select: selectFields,
    }),
    prisma.appointment.findMany({
      where: { customerId: customer.id, status: { in: ["COMPLETED", "CANCELLED", "NO_SHOW", "RESCHEDULED"] } },
      orderBy: { startTime: "desc" },
      select: selectFields,
      take: 25,
    }),
  ]);
  return { upcoming, history };
}

export async function checkInAppointment(appointmentId: string) {
  const customer = await requireCustomer();
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment || appointment.customerId !== customer.id) {
    return { error: "Appointment not found." };
  }
  if (!["PENDING", "CONFIRMED"].includes(appointment.status)) {
    return { error: "This appointment can't be checked in." };
  }

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: "CHECKED_IN", checkedInAt: new Date() },
  });

  return { success: true };
}

export async function cancelAppointment(appointmentId: string) {
  const customer = await requireCustomer();

  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment || appointment.customerId !== customer.id) {
    return { error: "Appointment not found." };
  }
  if (!["PENDING", "CONFIRMED"].includes(appointment.status)) {
    return { error: "This appointment can no longer be cancelled." };
  }

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: "CANCELLED", cancelReason: "Cancelled by customer" },
  });

  await prisma.auditLog.create({
    data: { userId: customer.userId, action: "APPOINTMENT_CANCELLED", entity: "Appointment", entityId: appointmentId },
  });

  await offerSlotToWaitlist({ serviceId: appointment.serviceId, startTime: appointment.startTime });

  return { success: true };
}

export async function rescheduleAppointment(appointmentId: string, newStartTime: string) {
  const customer = await requireCustomer();
  const startTime = new Date(newStartTime);

  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: { service: true } });
  if (!appointment || appointment.customerId !== customer.id) {
    return { error: "Appointment not found." };
  }
  if (!["PENDING", "CONFIRMED"].includes(appointment.status)) {
    return { error: "This appointment can no longer be rescheduled." };
  }

  const location = await prisma.location.findUniqueOrThrow({ where: { id: appointment.locationId } });
  const dayAppointments = await prisma.appointment.findMany({
    where: {
      locationId: appointment.locationId,
      id: { not: appointmentId },
      startTime: { gte: startOfDay(startTime), lte: endOfDay(startTime) },
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startTime: true, endTime: true, barberId: true },
  });
  const existing: ExistingAppointment[] = dayAppointments;

  try {
    const { endTime } = assertSlotIsBookable({
      startTime,
      durationMin: appointment.service.durationMin,
      hours: { openTime: location.openTime, closeTime: location.closeTime },
      existingAppointments: existing,
      barberId: appointment.barberId,
    });

    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { startTime, endTime, status: "CONFIRMED" },
    });

    await prisma.auditLog.create({
      data: { userId: customer.userId, action: "APPOINTMENT_RESCHEDULED", entity: "Appointment", entityId: appointmentId },
    });

    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not reschedule." };
  }
}
