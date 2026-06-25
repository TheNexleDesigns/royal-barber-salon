import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GlassCard } from "@/components/ui/GlassCard";
import { format } from "date-fns";

export default async function ReceiptsPage() {
  const customer = await requireCustomer();

  const payments = await prisma.payment.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: { appointment: { include: { service: true } } },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl text-white">Receipts</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Use your browser's print dialog (Ctrl/Cmd+P → Save as PDF) to download any receipt below.
      </p>

      {payments.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-500">No payments yet.</p>
      ) : (
        <div className="mt-8 space-y-4">
          {payments.map((p) => (
            <GlassCard key={p.id} className="print:border-black print:bg-white print:text-black">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-lg text-white">Royal Barber Salon</p>
                  <p className="text-xs text-neutral-500">Receipt {p.receiptNumber}</p>
                </div>
                <span className="text-xs text-neutral-500">{format(p.createdAt, "MMM d, yyyy")}</span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
                <span className="text-neutral-300">{p.appointment.service.name}</span>
                <span className="text-brand-teal">${p.amount.toString()}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-neutral-500">
                <span>{p.method}</span>
                <span>{p.status}</span>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
