"use server";

import { z } from "zod";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { startOfMonth, endOfMonth } from "date-fns";

export async function getBarbers() {
  await requireStaff();
  const barbers = await prisma.barber.findMany({
    include: { user: true, schedules: true },
    orderBy: { createdAt: "asc" },
  });

  const now = new Date();
  const performance = await Promise.all(
    barbers.map(async (b) => {
      const [completedCount, revenue] = await Promise.all([
        prisma.appointment.count({
          where: { barberId: b.id, status: "COMPLETED", startTime: { gte: startOfMonth(now), lte: endOfMonth(now) } },
        }),
        prisma.payment.aggregate({
          where: {
            status: { in: ["PAID", "DEPOSIT_PAID"] },
            appointment: { barberId: b.id, startTime: { gte: startOfMonth(now), lte: endOfMonth(now) } },
          },
          _sum: { amount: true },
        }),
      ]);
      return { barberId: b.id, completedThisMonth: completedCount, revenueThisMonth: (revenue._sum.amount ?? 0).toString() };
    })
  );

  return barbers.map((b) => ({
    id: b.id,
    bio: b.bio,
    isActive: b.isActive,
    specialties: b.specialties,
    user: { fullName: b.user.fullName, phone: b.user.phone },
    schedules: b.schedules,
    ...performance.find((p) => p.barberId === b.id)!,
  }));
}

const AddBarberSchema = z.object({ phone: z.string().min(7), bio: z.string().optional(), fullName: z.string().optional() });

export async function addBarberByPhone(formData: FormData) {
  const parsed = AddBarberSchema.safeParse({
    phone: formData.get("phone"),
    bio: formData.get("bio"),
    fullName: formData.get("fullName"),
  });
  if (!parsed.success) return { error: "Enter a valid phone number." };

  await requireStaff();
  const { phone, bio, fullName } = parsed.data;

  let user = await prisma.user.findFirst({ where: { phone } });

  if (!user) {
    if (!fullName) {
      return { error: "No account found with that phone number. Enter their full name to create one." };
    }
    user = await prisma.user.create({
      data: { username: `barber_${nanoid(6)}`, fullName, phone, role: "BARBER" },
    });
  }

  const existingBarber = await prisma.barber.findUnique({ where: { userId: user.id } });
  if (existingBarber) return { error: "This person is already a barber." };

  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { role: "BARBER" } }),
    prisma.barber.create({ data: { userId: user.id, locationId: location.id, bio } }),
  ]);

  return { success: true };
}

export async function toggleBarberActive(barberId: string, isActive: boolean) {
  await requireStaff();
  await prisma.barber.update({ where: { id: barberId }, data: { isActive } });
  return { success: true };
}

const ScheduleSchema = z.object({
  barberId: z.string().uuid(),
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: z.string(),
  endTime: z.string(),
});

export async function setBarberSchedule(formData: FormData) {
  const parsed = ScheduleSchema.safeParse({
    barberId: formData.get("barberId"),
    dayOfWeek: formData.get("dayOfWeek"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
  });
  if (!parsed.success) return { error: "Invalid schedule details." };

  await requireStaff();
  const { barberId, dayOfWeek, startTime, endTime } = parsed.data;

  const existing = await prisma.barberSchedule.findFirst({ where: { barberId, dayOfWeek } });
  if (existing) {
    await prisma.barberSchedule.update({ where: { id: existing.id }, data: { startTime, endTime, isOff: false } });
  } else {
    await prisma.barberSchedule.create({ data: { barberId, dayOfWeek, startTime, endTime } });
  }

  return { success: true };
}
