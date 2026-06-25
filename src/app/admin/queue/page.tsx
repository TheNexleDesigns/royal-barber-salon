"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getQueueData, addWalkIn, updateAppointmentStatus } from "./actions";
import { getBookingOptions } from "../../dashboard/book/actions";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";

type QueueItem = {
  id: string;
  status: string;
  checkedInAt: string | null;
  customer: { user: { fullName: string } };
  service: { name: string };
};

const statusStyles: Record<string, string> = {
  CHECKED_IN: "border-green-500 text-green-400",
  IN_SERVICE: "border-blue-500 text-blue-400",
  PENDING: "border-yellow-500 text-yellow-400",
  CONFIRMED: "border-yellow-500 text-yellow-400",
  COMPLETED: "border-neutral-500 text-neutral-400",
  NO_SHOW: "border-red-500 text-red-400",
  RESCHEDULED: "border-orange-500 text-orange-400",
};

export default function QueuePage() {
  const showToast = useToast();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [waitlist, setWaitlist] = useState<{ id: string; customer: { user: { fullName: string } } }[]>([]);
  const [pending, setPending] = useState<QueueItem[]>([]);
  const [services, setServices] = useState<{ id: string; name: string }[]>([]);
  const [isPending, startTransition] = useTransition();
  const [walkInMessage, setWalkInMessage] = useState<string | null>(null);

  function refresh() {
    getQueueData().then((res) => {
      setQueue(res.queue as unknown as QueueItem[]);
      setWaitlist(res.waitlist as never);
      setPending(res.pendingCheckIn as unknown as QueueItem[]);
    });
  }

  useEffect(() => {
    refresh();
    getBookingOptions().then(({ services }) => setServices(services));

    const supabase = createClient();
    const channel = supabase
      .channel("admin-queue")
      .on("postgres_changes", { event: "*", schema: "public", table: "Appointment" }, () => refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "WaitlistEntry" }, () => refresh())
      .subscribe();

    // Fallback in case the Realtime publication isn't enabled yet for
    // these tables (see SETUP.md) — harmless if it is.
    const interval = setInterval(refresh, 60000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  function handleStatus(id: string, status: string) {
    startTransition(async () => {
      await updateAppointmentStatus(id, status as never);
      refresh();
    });
  }

  function handleWalkIn(formData: FormData) {
    startTransition(async () => {
      const result = await addWalkIn(formData);
      setWalkInMessage(result.error ?? "Walk-in added to queue.");
      showToast(result.error ?? "Walk-in added to queue.", result.error ? "error" : "success");
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Live Queue</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="text-sm uppercase tracking-wide text-neutral-500">In Shop ({queue.length})</h2>
          <div className="mt-3 space-y-3">
            {queue.length === 0 && <p className="text-sm text-neutral-500">No one checked in right now.</p>}
            {queue.map((item) => (
              <GlassCard key={item.id} className={`flex items-center justify-between border-l-4 ${statusStyles[item.status]}`}>
                <div>
                  <p className="font-medium text-white">{item.customer.user.fullName}</p>
                  <p className="text-sm text-neutral-400">{item.service.name}</p>
                </div>
                <div className="flex gap-2">
                  {item.status === "CHECKED_IN" && (
                    <Button variant="secondary" className="text-xs" disabled={isPending} onClick={() => handleStatus(item.id, "IN_SERVICE")}>
                      Start Service
                    </Button>
                  )}
                  {item.status === "IN_SERVICE" && (
                    <Button className="text-xs" disabled={isPending} onClick={() => handleStatus(item.id, "COMPLETED")}>
                      Complete
                    </Button>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>

          <h2 className="mt-10 text-sm uppercase tracking-wide text-neutral-500">
            Today's Bookings — Awaiting Check-In ({pending.length})
          </h2>
          <div className="mt-3 space-y-3">
            {pending.length === 0 && <p className="text-sm text-neutral-500">Nothing pending.</p>}
            {pending.map((item) => (
              <GlassCard key={item.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">{item.customer.user.fullName}</p>
                  <p className="text-sm text-neutral-400">{item.service.name}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" className="text-xs" disabled={isPending} onClick={() => handleStatus(item.id, "CHECKED_IN")}>
                    Check In
                  </Button>
                  <Button variant="ghost" className="text-xs text-red-400" disabled={isPending} onClick={() => handleStatus(item.id, "NO_SHOW")}>
                    No Show
                  </Button>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>

        <div>
          <GlassCard>
            <h2 className="font-display text-lg text-white">Add Walk-In</h2>
            <form action={handleWalkIn} className="mt-4 space-y-3">
              <input name="name" placeholder="Name" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
              <input name="phone" placeholder="Phone number" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
              <select name="serviceId" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white">
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              {walkInMessage && <p className="text-sm text-brand-teal">{walkInMessage}</p>}
              <Button type="submit" disabled={isPending} className="w-full text-sm">
                Add to Queue
              </Button>
            </form>
          </GlassCard>

          <h2 className="mt-8 text-sm uppercase tracking-wide text-neutral-500">Waiting List ({waitlist.length})</h2>
          <div className="mt-3 space-y-3">
            {waitlist.length === 0 && <p className="text-sm text-neutral-500">Empty.</p>}
            {waitlist.map((w) => (
              <GlassCard key={w.id} className="text-sm">{w.customer.user.fullName}</GlassCard>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
