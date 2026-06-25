import { requireStaff } from "@/lib/auth";
import { GlassCard } from "@/components/ui/GlassCard";
import { getRevenueTrend, getPopularServices, getPeakHours, getRetentionStats } from "@/lib/data/analytics";
import { RevenueTrendChart, PopularServicesChart, PeakHoursChart } from "@/components/admin/AnalyticsCharts";

export default async function AnalyticsPage() {
  await requireStaff();

  const [revenue, popular, peakHours, retention] = await Promise.all([
    getRevenueTrend(30),
    getPopularServices(),
    getPeakHours(),
    getRetentionStats(),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Analytics</h1>

      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Total Customers</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">{retention.totalCustomers}</p>
        </GlassCard>
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Repeat Customers (2+ visits)</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">{retention.repeatCustomers}</p>
        </GlassCard>
        <GlassCard>
          <p className="text-xs uppercase text-neutral-500">Gold / VIP Members</p>
          <p className="mt-2 font-display text-2xl text-brand-teal">{retention.vipCustomers}</p>
        </GlassCard>
      </div>

      <GlassCard className="mt-8">
        <h2 className="font-display text-lg text-white">Revenue Trend (30 Days)</h2>
        <div className="mt-4">
          <RevenueTrendChart data={revenue} />
        </div>
      </GlassCard>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <GlassCard>
          <h2 className="font-display text-lg text-white">Popular Services</h2>
          <div className="mt-4">
            {popular.length === 0 ? (
              <p className="text-sm text-neutral-500">No completed appointments yet.</p>
            ) : (
              <PopularServicesChart data={popular} />
            )}
          </div>
        </GlassCard>
        <GlassCard>
          <h2 className="font-display text-lg text-white">Peak Hours</h2>
          <div className="mt-4">
            {peakHours.length === 0 ? (
              <p className="text-sm text-neutral-500">No completed appointments yet.</p>
            ) : (
              <PeakHoursChart data={peakHours} />
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
