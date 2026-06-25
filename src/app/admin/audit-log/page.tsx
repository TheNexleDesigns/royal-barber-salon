import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GlassCard } from "@/components/ui/GlassCard";
import { format } from "date-fns";

export default async function AuditLogPage() {
  await requireStaff();

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { fullName: true } } },
  });

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Audit Log</h1>
      <p className="mt-1 text-sm text-neutral-500">Most recent 100 actions across the system.</p>

      <div className="mt-8 space-y-2">
        {logs.length === 0 && <p className="text-sm text-neutral-500">No activity recorded yet.</p>}
        {logs.map((log) => (
          <GlassCard key={log.id} className="flex items-center justify-between text-sm">
            <div>
              <span className="text-white">{log.action}</span>
              <span className="ml-2 text-neutral-500">
                {log.entity}{log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ""}
              </span>
            </div>
            <div className="text-right text-xs text-neutral-500">
              <p>{log.user?.fullName ?? "System"}</p>
              <p>{format(log.createdAt, "MMM d, h:mm a")}</p>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
