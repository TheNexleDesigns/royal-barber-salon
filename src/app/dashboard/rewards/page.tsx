import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GlassCard } from "@/components/ui/GlassCard";
import { format } from "date-fns";

export default async function RewardsPage() {
  const customer = await requireCustomer();

  const [loyaltyEvents, referrals, rewards] = await Promise.all([
    prisma.loyaltyEvent.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.referral.findMany({
      where: { referrerId: customer.id },
      include: { referee: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.reward.findMany({ where: { isActive: true }, orderBy: { pointsCost: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Rewards & Referrals</h1>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Loyalty Points</p>
          <p className="mt-2 font-display text-3xl text-brand-teal">{customer.loyaltyPoints}</p>
          <p className="mt-1 text-xs text-neutral-500">Membership: {customer.membershipLevel}</p>
        </GlassCard>
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Your Referral Code</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">{customer.referralCode}</p>
          <p className="mt-1 text-xs text-neutral-500">
            Share this code — earn 25 points when a friend completes their first visit.
          </p>
        </GlassCard>
      </div>

      <div className="mt-10">
        <h2 className="font-display text-xl text-white">Available Rewards</h2>
        {rewards.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">No rewards configured yet.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {rewards.map((r) => (
              <GlassCard key={r.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">{r.name}</p>
                  <p className="text-sm text-neutral-400">{r.description}</p>
                </div>
                <span className="text-brand-teal">{r.pointsCost} pts</span>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10">
        <h2 className="font-display text-xl text-white">Your Referrals</h2>
        {referrals.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">No referrals yet.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {referrals.map((r) => (
              <GlassCard key={r.id} className="flex items-center justify-between text-sm">
                <span>{r.referee?.user.fullName ?? "Pending"}</span>
                <span className={r.completed ? "text-brand-teal" : "text-yellow-400"}>
                  {r.completed ? "Completed (+25 pts)" : "Awaiting first visit"}
                </span>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10">
        <h2 className="font-display text-xl text-white">Points History</h2>
        {loyaltyEvents.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">No activity yet.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {loyaltyEvents.map((e) => (
              <div key={e.id} className="flex items-center justify-between border-b border-white/5 pb-2 text-sm">
                <span className="text-neutral-300">{e.reason}</span>
                <span className="flex gap-4">
                  <span className={e.points >= 0 ? "text-brand-teal" : "text-red-400"}>
                    {e.points >= 0 ? "+" : ""}{e.points}
                  </span>
                  <span className="text-neutral-500">{format(e.createdAt, "MMM d")}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
