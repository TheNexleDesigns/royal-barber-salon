import { addMinutes, isAfter, isBefore, parse, format, startOfDay } from "date-fns";
import { z } from "zod";

export const BookingRequestSchema = z.object({
  customerId: z.string().uuid(),
  serviceId: z.string().uuid(),
  barberId: z.string().uuid().nullable().optional(),
  locationId: z.string().uuid(),
  startTime: z.coerce.date(),
});

export type BookingRequest = z.infer<typeof BookingRequestSchema>;

export interface BusinessHoursWindow {
  openTime: string; // "09:00"
  closeTime: string; // "18:00"
}

export interface ExistingAppointment {
  startTime: Date;
  endTime: Date;
  barberId: string | null;
}

/**
 * Generates available time slots for a given day, location, and service duration.
 * Slots respect business hours, exclude past times, and exclude any slot that would
 * overlap an existing (non-cancelled) appointment for the same barber/location.
 */
export function generateAvailableSlots(params: {
  date: Date;
  hours: BusinessHoursWindow;
  durationMin: number;
  existingAppointments: ExistingAppointment[];
  barberId?: string | null;
  now?: Date;
  slotIntervalMin?: number; // granularity of slot start times, defaults to durationMin
}): Date[] {
  const {
    date,
    hours,
    durationMin,
    existingAppointments,
    barberId,
    now = new Date(),
    slotIntervalMin = durationMin,
  } = params;

  const dayStart = startOfDay(date);
  const open = parse(hours.openTime, "HH:mm", dayStart);
  const close = parse(hours.closeTime, "HH:mm", dayStart);

  const relevant = existingAppointments.filter(
    (a) => !barberId || a.barberId === barberId
  );

  const slots: Date[] = [];
  let cursor = open;

  while (isBefore(addMinutes(cursor, durationMin), close) || +addMinutes(cursor, durationMin) === +close) {
    const slotEnd = addMinutes(cursor, durationMin);

    const isPast = isBefore(cursor, now);
    const overlaps = relevant.some(
      (a) => isBefore(cursor, a.endTime) && isBefore(a.startTime, slotEnd)
    );

    if (!isPast && !overlaps) {
      slots.push(new Date(cursor));
    }

    cursor = addMinutes(cursor, slotIntervalMin);
  }

  return slots;
}

/**
 * Validates a single booking request against business rules before insert.
 * Throws a descriptive error if invalid — callers (server actions) catch and
 * surface to the UI.
 */
export function assertSlotIsBookable(params: {
  startTime: Date;
  durationMin: number;
  hours: BusinessHoursWindow;
  existingAppointments: ExistingAppointment[];
  barberId?: string | null;
  now?: Date;
}) {
  const { startTime, durationMin, hours, existingAppointments, barberId, now = new Date() } = params;
  const endTime = addMinutes(startTime, durationMin);
  const dayStart = startOfDay(startTime);
  const open = parse(hours.openTime, "HH:mm", dayStart);
  const close = parse(hours.closeTime, "HH:mm", dayStart);

  if (isBefore(startTime, now)) {
    throw new Error("Cannot book an appointment in the past.");
  }
  if (isBefore(startTime, open) || isAfter(endTime, close)) {
    throw new Error("Appointment must be within business hours.");
  }

  const relevant = existingAppointments.filter(
    (a) => !barberId || a.barberId === barberId
  );
  const conflict = relevant.some(
    (a) => isBefore(startTime, a.endTime) && isBefore(a.startTime, endTime)
  );
  if (conflict) {
    throw new Error("This time slot was just booked. Please choose another.");
  }

  return { startTime, endTime };
}

export function formatSlotLabel(slot: Date): string {
  return format(slot, "h:mm a");
}
