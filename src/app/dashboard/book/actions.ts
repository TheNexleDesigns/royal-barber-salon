"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import {
  generateAvailableSlots,
  assertSlotIsBookable,
  type ExistingAppointment,
} from "@/lib/booking-engine";
import { startOfDay, endOfDay } from "date-fns";

async function getLocationOrPrimary(locationId?: string) {
  if (locationId) {
    const location = await prisma.location.findUnique({ where: { id: locationId } });
    if (location && location.isActive) return location;
  }
  const location = await prisma.location.findFirst({ where: { isActive: true }, orderBy: { isPrimary: "desc" } });
  if (!location) throw new Error("No active location configured yet.");
  return location;
}

async function getHoursForDate(locationId: string, date: Date) {
  const location = await prisma.location.findUniqueOrThrow({ where: { id: locationId } });
  const dayOfWeek = date.getDay();

  const [override, blocked, closureSetting] = await Promise.all([
    prisma.businessHours.findFirst({ where: { locationId, dayOfWeek } }),
    prisma.blockedDate.findFirst({ where: { locationId, date: { gte: startOfDay(date), lte: endOfDay(date) } } }),
    prisma.setting.findUnique({ where: { key: "shop_closed" } }),
  ]);

  const isEmergencyClosed = Boolean((closureSetting?.value as { closed?: boolean } | undefined)?.closed);
  if (blocked || override?.isClosed || isEmergencyClosed) return null;

  return {
    openTime: override?.openTime ?? location.openTime,
    closeTime: override?.closeTime ?? location.closeTime,
  };
}

export async function getBookingOptions() {
  const [services, barbers, locations] = await Promise.all([
    prisma.service.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.barber.findMany({ where: { isActive: true }, include: { user: true } }),
    prisma.location.findMany({ where: { isActive: true }, orderBy: { isPrimary: "desc" } }),
  ]);

  return {
    services: services.map((s) => ({ ...s, price: s.price.toString() })),
    barbers: barbers.map((b) => ({ id: b.id, user: { fullName: b.user.fullName } })),
    locations: locations.map((l) => ({ id: l.id, name: l.name, isPrimary: l.isPrimary })),
  };
}

export async function getSlotsForDate(params: { date: string; serviceId: string; barberId?: string; locationId?: string }) {
  const date = new Date(params.date);
  const location = await getLocationOrPrimary(params.locationId);
  const hours = await getHoursForDate(location.id, date);
  if (!hours) return { slots: [], closed: true };

  const service = await prisma.service.findUniqueOrThrow({ where: { id: params.serviceId } });

  const dayAppointments = await prisma.appointment.findMany({
    where: {
      locationId: location.id,
      startTime: { gte: startOfDay(date), lte: endOfDay(date) },
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startTime: true, endTime: true, barberId: true },
  });

  const existing: ExistingAppointment[] = dayAppointments;

  const slots = generateAvailableSlots({
    date,
    hours,
    durationMin: service.durationMin,
    existingAppointments: existing,
    barberId: params.barberId ?? null,
  });

  return { slots: slots.map((s) => s.toISOString()), closed: false };
}

const CreateAppointmentSchema = z.object({
  serviceId: z.string().uuid(),
  barberId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  startTime: z.coerce.date(),
});

export async function createAppointment(input: unknown) {
  const parsed = CreateAppointmentSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid booking details." };

  const customer = await requireCustomer();
  const { serviceId, barberId, locationId, startTime } = parsed.data;

  const activeBooking = await prisma.appointment.findFirst({
    where: { customerId: customer.id, status: { in: ["PENDING", "CONFIRMED"] } },
  });
  if (activeBooking) {
    return { error: "You already have an active booking. Cancel or reschedule it before booking another." };
  }

  const location = await getLocationOrPrimary(locationId);
  const hours = await getHoursForDate(location.id, startTime);
  if (!hours) return { error: "The shop is closed on this date." };

  const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });

  const dayAppointments = await prisma.appointment.findMany({
    where: {
      locationId: location.id,
      startTime: { gte: startOfDay(startTime), lte: endOfDay(startTime) },
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startTime: true, endTime: true, barberId: true },
  });

  try {
    const { endTime } = assertSlotIsBookable({
      startTime,
      durationMin: service.durationMin,
      hours,
      existingAppointments: dayAppointments,
      barberId: barberId ?? null,
    });

    const appointment = await prisma.appointment.create({
      data: {
        customerId: customer.id,
        barberId: barberId ?? null,
        locationId: location.id,
        serviceId,
        startTime,
        endTime,
        status: "CONFIRMED",
      },
    });

    await prisma.notification.create({
      data: {
        userId: customer.userId,
        type: "BOOKING_CONFIRMATION",
        title: "Appointment confirmed",
        message: `Your ${service.name} appointment is confirmed for ${startTime.toLocaleString()}.`,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: customer.userId,
        action: "APPOINTMENT_CREATED",
        entity: "Appointment",
        entityId: appointment.id,
      },
    });

    return { success: true, appointmentId: appointment.id };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not book this slot." };
  }
}
