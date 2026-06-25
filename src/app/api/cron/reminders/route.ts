import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { subDays } from "date-fns";

// Triggered daily by Vercel Cron (see vercel.json). Protect with CRON_SECRET
// so this endpoint can't be hit by anyone who finds the URL.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const cutoff21 = subDays(now, 21);
  const cutoff28 = subDays(now, 28);

  const due21 = await prisma.haircutRecord.findMany({
    where: { reminder21Sent: false, haircutDate: { lte: cutoff21 } },
    include: { customer: true },
  });

  for (const record of due21) {
    await prisma.notification.create({
      data: {
        userId: record.customer.userId,
        type: "REMINDER_21_DAY",
        title: "Time for your next cut?",
        message: "It has been 21 days since your last haircut. It may be time for your next visit.",
      },
    });
    await prisma.haircutRecord.update({ where: { id: record.id }, data: { reminder21Sent: true } });
  }

  const due28 = await prisma.haircutRecord.findMany({
    where: { reminder28Sent: false, haircutDate: { lte: cutoff28 } },
    include: { customer: true },
  });

  for (const record of due28) {
    await prisma.notification.create({
      data: {
        userId: record.customer.userId,
        type: "REMINDER_28_DAY",
        title: "We miss you at Royal Barber Salon",
        message: "It's been 4 weeks since your last visit — book your next appointment today.",
      },
    });
    await prisma.haircutRecord.update({ where: { id: record.id }, data: { reminder28Sent: true } });
  }

  return NextResponse.json({ sent21: due21.length, sent28: due28.length });
}
