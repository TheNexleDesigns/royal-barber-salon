"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import {
  getSettingsData,
  updateDefaultHours,
  addBlockedDate,
  removeBlockedDate,
  setEmergencyClosure,
} from "./actions";

type BlockedDate = { id: string; date: string; reason: string | null };

export default function SettingsPage() {
  const [hours, setHours] = useState({ openTime: "09:00", closeTime: "18:00" });
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [isClosed, setIsClosed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    getSettingsData().then((res) => {
      setHours({ openTime: res.location.openTime, closeTime: res.location.closeTime });
      setBlockedDates(res.blockedDates as unknown as BlockedDate[]);
      setIsClosed(res.isClosed);
    });
  }
  useEffect(refresh, []);

  function handleHours(formData: FormData) {
    startTransition(async () => {
      const result = await updateDefaultHours(formData);
      setMessage(result.error ?? "Hours updated.");
      refresh();
    });
  }

  function handleBlock(formData: FormData) {
    startTransition(async () => {
      await addBlockedDate(formData);
      refresh();
    });
  }

  function removeBlock(id: string) {
    startTransition(async () => {
      await removeBlockedDate(id);
      refresh();
    });
  }

  function toggleClosure() {
    startTransition(async () => {
      await setEmergencyClosure(!isClosed);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Shop Settings</h1>

      <GlassCard className={`mt-8 max-w-xl ${isClosed ? "border border-red-500" : ""}`}>
        <h2 className="font-display text-lg text-white">Emergency Closure Mode</h2>
        <p className="mt-2 text-sm text-neutral-400">
          {isClosed
            ? "The shop is currently marked CLOSED — new bookings are blocked and customers see a closure message."
            : "The shop is open for bookings."}
        </p>
        <Button
          variant={isClosed ? "secondary" : "primary"}
          className={`mt-4 text-sm ${isClosed ? "" : "bg-red-500 hover:bg-red-400"}`}
          disabled={isPending}
          onClick={toggleClosure}
        >
          {isClosed ? "Reopen Shop" : "Activate Emergency Closure"}
        </Button>
      </GlassCard>

      <GlassCard className="mt-8 max-w-xl">
        <h2 className="font-display text-lg text-white">Default Business Hours</h2>
        <form action={handleHours} className="mt-4 flex items-end gap-4">
          <div>
            <label className="text-xs text-neutral-500">Opens</label>
            <input name="openTime" type="time" defaultValue={hours.openTime} className="mt-1 block rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-neutral-500">Closes</label>
            <input name="closeTime" type="time" defaultValue={hours.closeTime} className="mt-1 block rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" />
          </div>
          <Button type="submit" disabled={isPending} className="text-sm">Save</Button>
        </form>
        {message && <p className="mt-2 text-sm text-brand-teal">{message}</p>}
      </GlassCard>

      <GlassCard className="mt-8 max-w-xl">
        <h2 className="font-display text-lg text-white">Holidays & Blocked Dates</h2>
        <form action={handleBlock} className="mt-4 flex items-end gap-3">
          <input name="date" type="date" required className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" />
          <input name="reason" placeholder="Reason (e.g. Christmas)" className="flex-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" />
          <Button type="submit" disabled={isPending} className="text-sm">Block</Button>
        </form>
        <div className="mt-4 space-y-2">
          {blockedDates.length === 0 && <p className="text-sm text-neutral-500">No blocked dates.</p>}
          {blockedDates.map((b) => (
            <div key={b.id} className="flex items-center justify-between text-sm">
              <span>{format(new Date(b.date), "MMM d, yyyy")} — {b.reason}</span>
              <button onClick={() => removeBlock(b.id)} className="text-xs text-red-400 hover:underline">Remove</button>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
