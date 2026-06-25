"use client";

import { useEffect, useState, useTransition } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getBarbers, addBarberByPhone, toggleBarberActive, setBarberSchedule } from "./actions";

type Barber = {
  id: string;
  bio: string | null;
  isActive: boolean;
  specialties: string[];
  user: { fullName: string; phone: string };
  schedules: { id: string; dayOfWeek: number; startTime: string; endTime: string; isOff: boolean }[];
  completedThisMonth: number;
  revenueThisMonth: string;
};

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function BarbersPage() {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  function refresh() {
    getBarbers().then((res) => setBarbers(res as unknown as Barber[]));
  }
  useEffect(refresh, []);

  function handleAdd(formData: FormData) {
    startTransition(async () => {
      const result = await addBarberByPhone(formData);
      setMessage(result.error ?? "Barber added.");
      refresh();
    });
  }

  function toggleActive(id: string, isActive: boolean) {
    startTransition(async () => {
      await toggleBarberActive(id, !isActive);
      refresh();
    });
  }

  function handleSchedule(formData: FormData) {
    startTransition(async () => {
      await setBarberSchedule(formData);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Barbers</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {barbers.length === 0 && <p className="text-sm text-neutral-500">No barbers added yet.</p>}
          {barbers.map((b) => (
            <GlassCard key={b.id} className={selected === b.id ? "border border-brand-teal" : ""}>
              <div className="flex items-center justify-between">
                <div className="cursor-pointer" onClick={() => setSelected(b.id)}>
                  <p className="font-medium text-white">{b.user.fullName}</p>
                  <p className="text-sm text-neutral-400">{b.user.phone}</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    This month: {b.completedThisMonth} cuts · ${b.revenueThisMonth}
                  </p>
                </div>
                <Button variant="secondary" className="text-xs" disabled={isPending} onClick={() => toggleActive(b.id, b.isActive)}>
                  {b.isActive ? "Active" : "Inactive"}
                </Button>
              </div>

              {selected === b.id && (
                <form action={handleSchedule} className="mt-4 grid grid-cols-4 gap-2 border-t border-white/5 pt-4">
                  <input type="hidden" name="barberId" value={b.id} />
                  <select name="dayOfWeek" className="col-span-1 rounded-lg border border-white/10 bg-black/40 px-2 py-2 text-xs text-white">
                    {days.map((d, i) => (
                      <option key={d} value={i}>{d}</option>
                    ))}
                  </select>
                  <input name="startTime" type="time" defaultValue="09:00" className="rounded-lg border border-white/10 bg-black/40 px-2 py-2 text-xs text-white" />
                  <input name="endTime" type="time" defaultValue="18:00" className="rounded-lg border border-white/10 bg-black/40 px-2 py-2 text-xs text-white" />
                  <Button type="submit" disabled={isPending} className="text-xs">Set Day</Button>

                  <div className="col-span-4 mt-2 flex gap-2 text-xs text-neutral-400">
                    {b.schedules.map((s) => (
                      <span key={s.id} className="rounded bg-white/5 px-2 py-1">
                        {days[s.dayOfWeek]}: {s.startTime}–{s.endTime}
                      </span>
                    ))}
                  </div>
                </form>
              )}
            </GlassCard>
          ))}
        </div>

        <GlassCard>
          <h2 className="font-display text-lg text-white">Add Barber</h2>
          <p className="mt-2 text-xs text-neutral-500">
            If they already have a customer account, just enter their phone.
            Adding a full name creates a barber record for someone without an
            account yet — but note they won&apos;t be able to log in until a
            real Supabase Auth identity is set up for them (see SETUP.md).
          </p>
          <form action={handleAdd} className="mt-4 space-y-3">
            <input name="phone" placeholder="Phone number" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <input name="fullName" placeholder="Full name (only if new)" className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <input name="bio" placeholder="Short bio (optional)" className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            {message && <p className="text-sm text-brand-teal">{message}</p>}
            <Button type="submit" disabled={isPending} className="w-full text-sm">
              Add as Barber
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
