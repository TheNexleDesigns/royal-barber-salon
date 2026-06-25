import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GlassCard } from "@/components/ui/GlassCard";
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, format } from "date-fns";

async function sumPayments(start: Date, end: Date) {
  const result = await prisma.payment.aggregate({
    where: { paidAt: { gte: start, lte: end }, status: { in: ["PAID", "DEPOSIT_PAID"] } },
    _sum: { amount: true },
  });
  return result._sum.amount?.toString() ?? "0.00";
}

export default async function CommandCenterPage() {
  await requireStaff();
  const now = new Date();

  const [
    todayAppointments,
    queue,
    waitlist,
    dailyRevenue,
    weeklyRevenue,
    monthlyRevenue,
    newCustomers,
    lowStock,
    unreadNotifications,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: { startTime: { gte: startOfDay(now), lte: endOfDay(now) } },
      orderBy: { startTime: "asc" },
      include: { customer: { include: { user: true } }, service: true, barber: { include: { user: true } } },
    }),
    prisma.appointment.findMany({
      where: { status: { in: ["CHECKED_IN", "IN_SERVICE"] } },
      orderBy: { checkedInAt: "asc" },
      include: { customer: { include: { user: true } }, service: true },
    }),
    prisma.waitlistEntry.findMany({ where: { status: "WAITING" }, include: { customer: { include: { user: true } } } }),
    sumPayments(startOfDay(now), endOfDay(now)),
    sumPayments(startOfWeek(now), endOfWeek(now)),
    sumPayments(startOfMonth(now), endOfMonth(now)),
    prisma.customer.count({ where: { registrationDate: { gte: startOfMonth(now) } } }),
    prisma.inventoryItem.findMany({ where: { quantity: { lte: 5 } } }),
    prisma.notification.count({ where: { isRead: false } }),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Command Center</h1>
      <p className="mt-1 text-sm text-neutral-500">{format(now, "EEEE, MMMM d, yyyy")}</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Today's Revenue</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">${dailyRevenue}</p>
        </GlassCard>
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Weekly Revenue</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">${weeklyRevenue}</p>
        </GlassCard>
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Monthly Revenue</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">${monthlyRevenue}</p>
        </GlassCard>
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">New Customers (This Month)</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">{newCustomers}</p>
        </GlassCard>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <GlassCard>
          <h2 className="font-display text-lg text-white">Today's Appointments ({todayAppointments.length})</h2>
          <div className="mt-4 space-y-3">
            {todayAppointments.length === 0 && <p className="text-sm text-neutral-500">Nothing booked today.</p>}
            {todayAppointments.map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-white/5 pb-2 text-sm">
                <span>
                  {format(a.startTime, "h:mm a")} — {a.customer.user.fullName} ({a.service.name})
                </span>
                <span className="text-xs text-neutral-500">{a.status}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <h2 className="font-display text-lg text-white">Live Queue ({queue.length})</h2>
          <div className="mt-4 space-y-3">
            {queue.length === 0 && <p className="text-sm text-neutral-500">Queue is empty.</p>}
            {queue.map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-white/5 pb-2 text-sm">
                <span>{a.customer.user.fullName} — {a.service.name}</span>
                <span className="text-xs text-brand-teal">{a.status}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <h2 className="font-display text-lg text-white">Waiting List ({waitlist.length})</h2>
          <div className="mt-4 space-y-3">
            {waitlist.length === 0 && <p className="text-sm text-neutral-500">No one on the waiting list.</p>}
            {waitlist.map((w) => (
              <div key={w.id} className="flex items-center justify-between border-b border-white/5 pb-2 text-sm">
                <span>{w.customer.user.fullName}</span>
                <span className="text-xs text-neutral-500">{format(w.preferredDate, "MMM d")}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <h2 className="font-display text-lg text-white">Alerts</h2>
          <div className="mt-4 space-y-2 text-sm">
            <p className="text-neutral-400">{unreadNotifications} unread notifications</p>
            {lowStock.length === 0 ? (
              <p className="text-neutral-500">No low-stock inventory alerts.</p>
            ) : (
              lowStock.map((item) => (
                <p key={item.id} className="text-red-400">
                  Low stock: {item.name} ({item.quantity} left)
                </p>
              ))
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
