import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { format } from "date-fns";

export default async function DashboardOverviewPage() {
  const customer = await requireCustomer();

  const nextAppointment = await prisma.appointment.findFirst({
    where: {
      customerId: customer.id,
      status: { in: ["PENDING", "CONFIRMED"] },
      startTime: { gte: new Date() },
    },
    orderBy: { startTime: "asc" },
    include: { service: true, barber: { include: { user: true } } },
  });

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Welcome back, {customer.user.fullName.split(" ")[0]}</h1>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <GlassCard>
          <p className="text-xs uppercase tracking-wide text-neutral-500">Next Appointment</p>
          {nextAppointment ? (
            <>
              <p className="mt-3 font-display text-xl text-brand-teal">
                {format(nextAppointment.startTime, "EEE, MMM d · h:mm a")}
              </p>
              <p className="mt-1 text-sm text-neutral-400">{nextAppointment.service.name}</p>
              {nextAppointment.barber && (
                <p className="text-xs text-neutral-500">with {nextAppointment.barber.user.fullName}</p>
              )}
            </>
          ) : (
            <>
              <p className="mt-3 text-sm text-neutral-400">No upcoming appointments.</p>
              <Button href="/dashboard/book" className="mt-4 text-sm">
                Book Now
              </Button>
            </>
          )}
        </GlassCard>

        <GlassCard>
          <p className="text-xs uppercase tracking-wide text-neutral-500">Loyalty Points</p>
          <p className="mt-3 font-display text-3xl text-brand-teal">{customer.loyaltyPoints}</p>
          <p className="mt-1 text-xs text-neutral-500">Membership: {customer.membershipLevel}</p>
        </GlassCard>

        <GlassCard>
          <p className="text-xs uppercase tracking-wide text-neutral-500">Recommended Next Visit</p>
          <p className="mt-3 text-sm text-neutral-300">
            {customer.nextRecommendedVisit
              ? format(customer.nextRecommendedVisit, "EEEE, MMM d")
              : "Book your first appointment to get a recommendation."}
          </p>
        </GlassCard>
      </div>

      <div className="mt-10">
        <h2 className="font-display text-xl text-white">Badges</h2>
        {customer.badges.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">No badges yet — your first visit unlocks one.</p>
        ) : (
          <div className="mt-4 flex gap-3">
            {customer.badges.map((cb) => (
              <span
                key={cb.id}
                className="rounded-full border border-brand-teal/30 bg-brand-teal/10 px-4 py-1.5 text-sm text-brand-teal"
              >
                {cb.badge.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10">
        <Link href="/dashboard/appointments" className="text-sm text-brand-teal hover:underline">
          View all appointments →
        </Link>
      </div>
    </div>
  );
}
