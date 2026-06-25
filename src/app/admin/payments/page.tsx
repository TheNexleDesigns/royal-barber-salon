"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getUnpaidAppointments, getRecentPayments, recordPayment, refundPayment } from "./actions";

type Unpaid = {
  id: string;
  startTime: string;
  customer: { user: { fullName: string } };
  service: { name: string; price: string };
};
type PaymentRow = {
  id: string;
  amount: string;
  method: string;
  status: string;
  receiptNumber: string;
  paidAt: string | null;
  customer: { user: { fullName: string } };
};

export default function PaymentsPage() {
  const [unpaid, setUnpaid] = useState<Unpaid[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    getUnpaidAppointments().then((res) => setUnpaid(res as unknown as Unpaid[]));
    getRecentPayments().then((res) => setPayments(res as unknown as PaymentRow[]));
  }

  useEffect(refresh, []);

  function handleCollect(appt: Unpaid) {
    startTransition(async () => {
      const result = await recordPayment({ appointmentId: appt.id, amount: appt.service.price, method: "CASH" });
      setMessage(result.error ?? `Payment recorded — receipt ${result.receiptNumber}`);
      refresh();
    });
  }

  function handleRefund(paymentId: string) {
    startTransition(async () => {
      await refundPayment(paymentId);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Payments</h1>

      <h2 className="mt-8 text-sm uppercase tracking-wide text-neutral-500">
        Awaiting Payment ({unpaid.length})
      </h2>
      <div className="mt-3 space-y-3">
        {unpaid.length === 0 && <p className="text-sm text-neutral-500">Nothing awaiting payment.</p>}
        {unpaid.map((appt) => (
          <GlassCard key={appt.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium text-white">{appt.customer.user.fullName}</p>
              <p className="text-sm text-neutral-400">
                {appt.service.name} — ${appt.service.price} — {format(new Date(appt.startTime), "MMM d, h:mm a")}
              </p>
            </div>
            <Button disabled={isPending} className="text-sm" onClick={() => handleCollect(appt)}>
              Collect Cash
            </Button>
          </GlassCard>
        ))}
      </div>

      {message && <p className="mt-4 text-sm text-brand-teal">{message}</p>}

      <h2 className="mt-10 text-sm uppercase tracking-wide text-neutral-500">Recent Receipts</h2>
      <div className="mt-3 space-y-3">
        {payments.map((p) => (
          <GlassCard key={p.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium text-white">{p.customer.user.fullName}</p>
              <p className="text-sm text-neutral-400">
                {p.receiptNumber} — ${p.amount} · {p.method} · {p.status}
              </p>
            </div>
            {p.status === "PAID" && (
              <Button variant="ghost" className="text-xs text-red-400" disabled={isPending} onClick={() => handleRefund(p.id)}>
                Refund
              </Button>
            )}
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
