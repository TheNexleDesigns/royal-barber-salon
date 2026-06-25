"use client";

import { useEffect, useState, useTransition } from "react";
import { format, addDays, subDays } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getAppointmentsForDate, createAppointmentAsStaff, cancelAppointmentAsStaff } from "./actions";
import { getBookingOptions } from "../../dashboard/book/actions";

type Appt = {
  id: string;
  startTime: string;
  status: string;
  isWalkIn: boolean;
  customer: { user: { fullName: string; phone: string } };
  service: { name: string; durationMin: number };
  barber: { user: { fullName: string } } | null;
};

function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export default function AdminAppointmentsPage() {
  const [date, setDate] = useState(todayISO());
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [services, setServices] = useState<{ id: string; name: string }[]>([]);
  const [barbers, setBarbers] = useState<{ id: string; user: { fullName: string } }[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function refresh() {
    getAppointmentsForDate(date).then((res) => setAppointments(res as unknown as Appt[]));
  }

  useEffect(refresh, [date]);
  useEffect(() => {
    getBookingOptions().then(({ services, barbers }) => {
      setServices(services);
      setBarbers(barbers);
    });
  }, []);

  function handleCreate(formData: FormData) {
    setMessage(null);
    startTransition(async () => {
      const startTime = `${date}T${formData.get("time")}`;
      const result = await createAppointmentAsStaff({
        customerPhone: formData.get("phone"),
        serviceId: formData.get("serviceId"),
        barberId: formData.get("barberId") || undefined,
        startTime,
      });
      setMessage(result.error ?? "Appointment created.");
      refresh();
    });
  }

  function handleCancel(id: string) {
    startTransition(async () => {
      await cancelAppointmentAsStaff(id);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Appointments</h1>

      <div className="mt-6 flex items-center gap-3">
        <Button variant="secondary" className="text-sm" onClick={() => setDate(format(subDays(new Date(date), 1), "yyyy-MM-dd"))}>
          ← Prev
        </Button>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-sm text-white" />
        <Button variant="secondary" className="text-sm" onClick={() => setDate(format(addDays(new Date(date), 1), "yyyy-MM-dd"))}>
          Next →
        </Button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {appointments.length === 0 && <p className="text-sm text-neutral-500">No appointments on this date.</p>}
          {appointments.map((a) => (
            <GlassCard key={a.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-white">
                  {format(new Date(a.startTime), "h:mm a")} — {a.customer.user.fullName}
                </p>
                <p className="text-sm text-neutral-400">
                  {a.service.name} ({a.service.durationMin} min){a.barber && ` · ${a.barber.user.fullName}`}
                  {a.isWalkIn && " · Walk-in"}
                </p>
                <p className="mt-1 text-xs text-neutral-500">{a.status}</p>
              </div>
              {["PENDING", "CONFIRMED"].includes(a.status) && (
                <Button variant="ghost" className="text-xs text-red-400" disabled={isPending} onClick={() => handleCancel(a.id)}>
                  Cancel
                </Button>
              )}
            </GlassCard>
          ))}
        </div>

        <GlassCard>
          <h2 className="font-display text-lg text-white">Create Appointment</h2>
          <form action={handleCreate} className="mt-4 space-y-3">
            <input name="phone" placeholder="Customer phone number" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <select name="serviceId" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white">
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select name="barberId" className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white">
              <option value="">No preference</option>
              {barbers.map((b) => (
                <option key={b.id} value={b.id}>{b.user.fullName}</option>
              ))}
            </select>
            <input name="time" type="time" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            {message && <p className="text-sm text-brand-teal">{message}</p>}
            <Button type="submit" disabled={isPending} className="w-full text-sm">
              Create
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
