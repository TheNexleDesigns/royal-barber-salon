"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { addMinutes, startOfDay, endOfDay } from "date-fns";
import { nanoid } from "nanoid";

export async function getQueueData() {
  await requireStaff();

  const customerSelect = { customer: { select: { user: { select: { fullName: true } } } } } as const;
  const serviceSelect = { service: { select: { name: true } } } as const;

  const [queue, waitlist, pendingCheckIn] = await Promise.all([
    prisma.appointment.findMany({
      where: { status: { in: ["CHECKED_IN", "IN_SERVICE"] } },
      orderBy: { checkedInAt: "asc" },
      select: { id: true, status: true, checkedInAt: true, ...customerSelect, ...serviceSelect },
    }),
    prisma.waitlistEntry.findMany({
      where: { status: "WAITING" },
      include: { customer: { include: { user: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.appointment.findMany({
      where: {
        status: { in: ["PENDING", "CONFIRMED"] },
        startTime: { gte: startOfDay(new Date()), lte: endOfDay(new Date()) },
      },
      orderBy: { startTime: "asc" },
      select: { id: true, status: true, checkedInAt: true, ...customerSelect, ...serviceSelect },
    }),
  ]);

  return {
    queue,
    waitlist: waitlist.map((w) => ({ id: w.id, customer: { user: { fullName: w.customer.user.fullName } } })),
    pendingCheckIn,
  };
}

const WalkInSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(7),
  serviceId: z.string().uuid(),
});

export async function addWalkIn(formData: FormData) {
  const parsed = WalkInSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    serviceId: formData.get("serviceId"),
  });
  if (!parsed.success) return { error: "Please check the walk-in details." };

  const staff = await requireStaff();
  const { name, phone, serviceId } = parsed.data;

  const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });

  let user = await prisma.user.findFirst({ where: { phone } });
  let customer;
  if (user) {
    customer = await prisma.customer.findUnique({ where: { userId: user.id } });
  }

  if (!user) {
    user = await prisma.user.create({
      data: {
        username: `walkin_${nanoid(6)}`,
        fullName: name,
        phone,
        role: "CUSTOMER",
      },
    });
  }
  if (!customer) {
    customer = await prisma.customer.create({
      data: { userId: user.id, referralCode: nanoid(8).toUpperCase() },
    });
  }

  const now = new Date();
  const appointment = await prisma.appointment.create({
    data: {
      customerId: customer.id,
      locationId: location.id,
      serviceId,
      startTime: now,
      endTime: addMinutes(now, service.durationMin),
      status: "CHECKED_IN",
      checkedInAt: now,
      isWalkIn: true,
    },
  });

  await prisma.auditLog.create({
    data: { userId: staff.id, action: "WALK_IN_ADDED", entity: "Appointment", entityId: appointment.id },
  });

  return { success: true };
}

const VISIT_BADGE_THRESHOLDS: Record<number, string> = {
  1: "First Visit",
  10: "10 Visits",
  25: "25 Visits",
  50: "50 Visits",
  100: "100 Visits",
};

async function updateRebookingRecommendation(customerId: string) {
  const pastVisits = await prisma.haircutRecord.findMany({
    where: { customerId },
    orderBy: { haircutDate: "asc" },
    select: { haircutDate: true },
  });

  let avgGapDays = 21; // sensible default until we have history
  if (pastVisits.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < pastVisits.length; i++) {
      const diffMs = pastVisits[i].haircutDate.getTime() - pastVisits[i - 1].haircutDate.getTime();
      gaps.push(diffMs / (1000 * 60 * 60 * 24));
    }
    avgGapDays = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
  }

  const lastVisit = pastVisits[pastVisits.length - 1]?.haircutDate ?? new Date();
  const nextRecommendedVisit = new Date(lastVisit.getTime() + avgGapDays * 24 * 60 * 60 * 1000);

  // Recommend the customer's most-used service and barber while we're at it.
  const [favoriteServiceGroup, preferredBarberGroup] = await Promise.all([
    prisma.haircutRecord.groupBy({ by: ["serviceId"], where: { customerId }, _count: { serviceId: true }, orderBy: { _count: { serviceId: "desc" } }, take: 1 }),
    prisma.haircutRecord.groupBy({ by: ["barberId"], where: { customerId }, _count: { barberId: true }, orderBy: { _count: { barberId: "desc" } }, take: 1 }),
  ]);

  await prisma.customer.update({
    where: { id: customerId },
    data: {
      nextRecommendedVisit,
      favoriteServiceId: favoriteServiceGroup[0]?.serviceId,
      preferredBarberId: preferredBarberGroup[0]?.barberId,
    },
  });
}

async function awardEligibleBadges(customerId: string, totalVisits: number) {
  const badgeName = VISIT_BADGE_THRESHOLDS[totalVisits];
  if (!badgeName) return;

  const badge = await prisma.badge.upsert({
    where: { name: badgeName },
    update: {},
    create: { name: badgeName, threshold: totalVisits },
  });

  await prisma.customerBadge.upsert({
    where: { customerId_badgeId: { customerId, badgeId: badge.id } },
    update: {},
    create: { customerId, badgeId: badge.id },
  });

  const customer = await prisma.customer.findUniqueOrThrow({ where: { id: customerId } });
  await prisma.notification.create({
    data: {
      userId: customer.userId,
      type: "LOYALTY_REWARD",
      title: "New badge unlocked",
      message: `You've earned the "${badgeName}" badge. Thanks for being a loyal customer!`,
    },
  });
}

async function completeFirstVisitReferral(refereeCustomerId: string) {
  const referral = await prisma.referral.findFirst({
    where: { refereeId: refereeCustomerId, completed: false },
  });
  if (!referral) return;

  await prisma.referral.update({ where: { id: referral.id }, data: { completed: true, rewardGranted: true } });
  await prisma.customer.update({
    where: { id: referral.referrerId },
    data: { loyaltyPoints: { increment: 25 } },
  });
  await prisma.loyaltyEvent.create({
    data: { customerId: referral.referrerId, points: 25, reason: "Referral completed" },
  });

  const referrer = await prisma.customer.findUniqueOrThrow({ where: { id: referral.referrerId } });
  await prisma.notification.create({
    data: {
      userId: referrer.userId,
      type: "REFERRAL_REWARD",
      title: "Referral reward earned",
      message: "A friend you referred completed their first visit — you've earned 25 loyalty points.",
    },
  });
}
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "IN_SERVICE",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
  "RESCHEDULED",
] as const;

export async function updateAppointmentStatus(appointmentId: string, status: (typeof STATUS_TRANSITIONS)[number]) {
  const staff = await requireStaff();

  const data: Record<string, unknown> = { status };
  if (status === "CHECKED_IN") data.checkedInAt = new Date();

  await prisma.appointment.update({ where: { id: appointmentId }, data });

  if (status === "COMPLETED") {
    const appointment = await prisma.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
      include: { customer: true },
    });
    const updatedCustomer = await prisma.customer.update({
      where: { id: appointment.customerId },
      data: {
        totalVisits: { increment: 1 },
        lastVisit: new Date(),
        loyaltyPoints: { increment: 10 },
      },
    });
    await prisma.loyaltyEvent.create({
      data: { customerId: appointment.customerId, points: 10, reason: "Visit completed" },
    });
    await prisma.haircutRecord.create({
      data: {
        appointmentId,
        customerId: appointment.customerId,
        barberId: appointment.barberId ?? (await prisma.barber.findFirstOrThrow()).id,
        serviceId: appointment.serviceId,
      },
    }).catch(() => null); // skip silently if no barber exists yet

    await awardEligibleBadges(appointment.customerId, updatedCustomer.totalVisits);
    await completeFirstVisitReferral(appointment.customerId);
    await updateRebookingRecommendation(appointment.customerId);
  }
  if (status === "NO_SHOW") {
    const appointment = await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId } });
    await prisma.customer.update({
      where: { id: appointment.customerId },
      data: { noShowCount: { increment: 1 } },
    });
  }

  await prisma.auditLog.create({
    data: { userId: staff.id, action: `APPOINTMENT_${status}`, entity: "Appointment", entityId: appointmentId },
  });

  return { success: true };
}
