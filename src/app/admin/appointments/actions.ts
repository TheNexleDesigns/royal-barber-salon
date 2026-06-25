"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { startOfDay, endOfDay } from "date-fns";
import { assertSlotIsBookable, type ExistingAppointment } from "@/lib/booking-engine";
import { offerSlotToWaitlist } from "@/lib/waitlist";

export async function getAppointmentsForDate(dateStr: string) {
  await requireStaff();
  const date = new Date(dateStr);

  const appointments = await prisma.appointment.findMany({
    where: { startTime: { gte: startOfDay(date), lte: endOfDay(date) } },
    orderBy: { startTime: "asc" },
    select: {
      id: true,
      startTime: true,
      status: true,
      isWalkIn: true,
      customer: { select: { user: { select: { fullName: true, phone: true } } } },
      service: { select: { name: true, durationMin: true } },
      barber: { select: { user: { select: { fullName: true } } } },
    },
  });

  return appointments;
}

const CreateSchema = z.object({
  customerPhone: z.string().min(7),
  serviceId: z.string().uuid(),
  barberId: z.string().uuid().optional(),
  startTime: z.coerce.date(),
});

export async function createAppointmentAsStaff(input: unknown) {
  const staff = await requireStaff();
  const parsed = CreateSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment details." };

  const { customerPhone, serviceId, barberId, startTime } = parsed.data;

  const user = await prisma.user.findFirst({ where: { phone: customerPhone }, include: { customer: true } });
  if (!user || !user.customer) {
    return { error: "No customer found with that phone number. Add them as a walk-in first, or have them register." };
  }

  const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });

  const dayAppointments = await prisma.appointment.findMany({
    where: {
      locationId: location.id,
      startTime: { gte: startOfDay(startTime), lte: endOfDay(startTime) },
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startTime: true, endTime: true, barberId: true },
  });
  const existing: ExistingAppointment[] = dayAppointments;

  try {
    const { endTime } = assertSlotIsBookable({
      startTime,
      durationMin: service.durationMin,
      hours: { openTime: location.openTime, closeTime: location.closeTime },
      existingAppointments: existing,
      barberId: barberId ?? null,
    });

    const appointment = await prisma.appointment.create({
      data: {
        customerId: user.customer.id,
        barberId: barberId ?? null,
        locationId: location.id,
        serviceId,
        startTime,
        endTime,
        status: "CONFIRMED",
      },
    });

    await prisma.auditLog.create({
      data: { userId: staff.id, action: "APPOINTMENT_CREATED_BY_STAFF", entity: "Appointment", entityId: appointment.id },
    });

    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not create appointment." };
  }
}

export async function cancelAppointmentAsStaff(appointmentId: string, reason?: string) {
  const staff = await requireStaff();
  const appointment = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: "CANCELLED", cancelReason: reason ?? "Cancelled by staff" },
  });
  await prisma.auditLog.create({
    data: { userId: staff.id, action: "APPOINTMENT_CANCELLED_BY_STAFF", entity: "Appointment", entityId: appointmentId },
  });
  await offerSlotToWaitlist({ serviceId: appointment.serviceId, startTime: appointment.startTime });
  return { success: true };
}
