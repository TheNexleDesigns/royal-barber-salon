import { prisma } from "@/lib/prisma";
import { subDays, format, startOfDay, endOfDay } from "date-fns";

export async function getRevenueTrend(days = 30) {
  const data: { date: string; revenue: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = subDays(new Date(), i);
    const result = await prisma.payment.aggregate({
      where: { paidAt: { gte: startOfDay(day), lte: endOfDay(day) }, status: { in: ["PAID", "DEPOSIT_PAID"] } },
      _sum: { amount: true },
    });
    data.push({ date: format(day, "MMM d"), revenue: Number(result._sum.amount ?? 0) });
  }
  return data;
}

export async function getPopularServices() {
  const grouped = await prisma.appointment.groupBy({
    by: ["serviceId"],
    where: { status: "COMPLETED" },
    _count: { serviceId: true },
  });

  const services = await prisma.service.findMany({ where: { id: { in: grouped.map((g) => g.serviceId) } } });
  return grouped
    .map((g) => ({
      name: services.find((s) => s.id === g.serviceId)?.name ?? "Unknown",
      count: g._count.serviceId,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

export async function getPeakHours() {
  const completed = await prisma.appointment.findMany({
    where: { status: "COMPLETED" },
    select: { startTime: true },
  });

  const buckets = new Array(24).fill(0);
  completed.forEach((a) => buckets[a.startTime.getHours()]++);

  return buckets
    .map((count, hour) => ({ hour: `${hour}:00`, count }))
    .filter((b) => b.count > 0);
}

export async function getRetentionStats() {
  const totalCustomers = await prisma.customer.count();
  const repeatCustomers = await prisma.customer.count({ where: { totalVisits: { gte: 2 } } });
  const vipCustomers = await prisma.customer.count({ where: { membershipLevel: { in: ["GOLD", "VIP"] } } });

  return { totalCustomers, repeatCustomers, vipCustomers };
}
