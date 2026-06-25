import { prisma } from "@/lib/prisma";
import { addMinutes } from "date-fns";

const OFFER_WINDOW_MINUTES = 15;

/**
 * Called whenever an appointment is cancelled. Finds the longest-waiting
 * customer on the waitlist for that service and offers them the freed slot,
 * time-limited. If they don't respond in time, a separate expiry job
 * (see /api/cron/waitlist-expiry) passes the offer to the next person.
 */
export async function offerSlotToWaitlist(params: { serviceId: string; startTime: Date }) {
  const entry = await prisma.waitlistEntry.findFirst({
    where: { serviceId: params.serviceId, status: "WAITING" },
    orderBy: { createdAt: "asc" },
    include: { customer: true },
  });

  if (!entry) return null;

  const offerExpiresAt = addMinutes(new Date(), OFFER_WINDOW_MINUTES);

  await prisma.waitlistEntry.update({
    where: { id: entry.id },
    data: { status: "OFFERED", offeredSlot: params.startTime, offerExpiresAt },
  });

  await prisma.notification.create({
    data: {
      userId: entry.customer.userId,
      type: "WAITLIST_OFFER",
      title: "A slot just opened up!",
      message: `A spot opened for your requested service at ${params.startTime.toLocaleString()}. You have ${OFFER_WINDOW_MINUTES} minutes to accept it before it's offered to the next person.`,
    },
  });

  return entry;
}

/**
 * Expires any offers past their window and passes the slot to the next
 * waiting customer. Call this from a cron job or from any page load that
 * touches the waitlist (cheap enough to run inline too).
 */
export async function expireStaleWaitlistOffers() {
  const expired = await prisma.waitlistEntry.findMany({
    where: { status: "OFFERED", offerExpiresAt: { lte: new Date() } },
  });

  for (const entry of expired) {
    await prisma.waitlistEntry.update({ where: { id: entry.id }, data: { status: "EXPIRED" } });
    if (entry.offeredSlot) {
      await offerSlotToWaitlist({ serviceId: entry.serviceId, startTime: entry.offeredSlot });
    }
  }

  return expired.length;
}
