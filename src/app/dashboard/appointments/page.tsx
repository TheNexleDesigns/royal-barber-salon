"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getMyAppointments, cancelAppointment, checkInAppointment } from "./actions";
import { submitReview } from "./review-actions";

type Appointment = {
  id: string;
  startTime: string;
  status: string;
  service: { name: string };
  barber: { user: { fullName: string } } | null;
};

const statusColors: Record<string, string> = {
  PENDING: "text-yellow-400",
  CONFIRMED: "text-brand-teal",
  CHECKED_IN: "text-green-400",
  IN_SERVICE: "text-blue-400",
  COMPLETED: "text-neutral-400",
  NO_SHOW: "text-red-400",
  CANCELLED: "text-red-400",
  RESCHEDULED: "text-orange-400",
};

export default function AppointmentsPage() {
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [history, setHistory] = useState<Appointment[]>([]);
  const [isPending, startTransition] = useTransition();
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  function refresh() {
    getMyAppointments().then((res) => {
      setUpcoming(res.upcoming as unknown as Appointment[]);
      setHistory(res.history as unknown as Appointment[]);
    });
  }

  useEffect(refresh, []);

  function handleCancel(id: string) {
    startTransition(async () => {
      await cancelAppointment(id);
      refresh();
    });
  }

  function handleCheckIn(id: string) {
    startTransition(async () => {
      await checkInAppointment(id);
      refresh();
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl text-white">My Appointments</h1>

      <h2 className="mt-8 text-sm uppercase tracking-wide text-neutral-500">Upcoming</h2>
      {upcoming.length === 0 ? (
        <p className="mt-3 text-sm text-neutral-500">No upcoming appointments.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {upcoming.map((appt) => (
            <GlassCard key={appt.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-white">{appt.service.name}</p>
                <p className="text-sm text-neutral-400">
                  {format(new Date(appt.startTime), "EEE, MMM d · h:mm a")}
                  {appt.barber && ` · with ${appt.barber.user.fullName}`}
                </p>
                <p className={`mt-1 text-xs ${statusColors[appt.status]}`}>{appt.status}</p>
              </div>
              {["PENDING", "CONFIRMED"].includes(appt.status) && (
                <div className="flex gap-2">
                  <Button
                    className="text-xs"
                    disabled={isPending}
                    onClick={() => handleCheckIn(appt.id)}
                  >
                    I&apos;m Here
                  </Button>
                  <Button
                    variant="secondary"
                    className="text-xs"
                    disabled={isPending}
                    onClick={() => handleCancel(appt.id)}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      <h2 className="mt-10 text-sm uppercase tracking-wide text-neutral-500">History</h2>
      {history.length === 0 ? (
        <p className="mt-3 text-sm text-neutral-500">No past appointments yet.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {history.map((appt) => (
            <GlassCard key={appt.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-white">{appt.service.name}</p>
                <p className="text-sm text-neutral-400">{format(new Date(appt.startTime), "EEE, MMM d · h:mm a")}</p>
              </div>
              <p className={`text-xs ${statusColors[appt.status]}`}>{appt.status}</p>
            </GlassCard>
          ))}
        </div>
      )}

      <div className="mt-10">
        <h2 className="text-sm uppercase tracking-wide text-neutral-500">Leave a Review</h2>
        <GlassCard className="mt-3">
          <form
            action={(formData) => {
              startTransition(async () => {
                const result = await submitReview(formData);
                setReviewMessage(result.error ?? "Thanks for your feedback!");
              });
            }}
            className="space-y-3"
          >
            <select name="rating" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{"★".repeat(n)}</option>
              ))}
            </select>
            <textarea name="comment" rows={3} placeholder="How was your visit?" className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            {reviewMessage && <p className="text-sm text-brand-teal">{reviewMessage}</p>}
            <Button type="submit" disabled={isPending} className="w-full text-sm">
              Submit Review
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
