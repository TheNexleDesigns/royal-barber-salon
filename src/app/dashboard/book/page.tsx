"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getBookingOptions, getSlotsForDate, createAppointment } from "./actions";
import { joinWaitlist, getMyWaitlistEntries, acceptWaitlistOffer, leaveWaitlist } from "./waitlist-actions";
import { useToast } from "@/components/ui/Toast";

type Service = { id: string; name: string; durationMin: number; price: string };
type Barber = { id: string; user: { fullName: string } };
type Location = { id: string; name: string; isPrimary: boolean };

function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

type WaitlistEntry = {
  id: string;
  status: string;
  offeredSlot: string | null;
  offerExpiresAt: string | null;
  service: { name: string };
};

export default function BookAppointmentPage() {
  const router = useRouter();
  const showToast = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [locationId, setLocationId] = useState<string>("");
  const [serviceId, setServiceId] = useState("");
  const [barberId, setBarberId] = useState<string>("");
  const [date, setDate] = useState(todayISO());
  const [slots, setSlots] = useState<string[]>([]);
  const [closed, setClosed] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>([]);

  function refreshWaitlist() {
    getMyWaitlistEntries().then((res) => setWaitlistEntries(res as unknown as WaitlistEntry[]));
  }

  useEffect(() => {
    getBookingOptions().then(({ services, barbers, locations }) => {
      setServices(services as unknown as Service[]);
      setBarbers(barbers as unknown as Barber[]);
      setLocations(locations as unknown as Location[]);
      if (services[0]) setServiceId(services[0].id);
      const primary = locations.find((l) => l.isPrimary) ?? locations[0];
      if (primary) setLocationId(primary.id);
    });
    refreshWaitlist();
  }, []);

  useEffect(() => {
    if (!serviceId) return;
    setSelectedSlot(null);
    getSlotsForDate({ date, serviceId, barberId: barberId || undefined, locationId: locationId || undefined }).then((res) => {
      setSlots(res.slots);
      setClosed(res.closed);
    });
  }, [serviceId, barberId, date, locationId]);

  function handleBook() {
    if (!selectedSlot) return;
    setError(null);
    startTransition(async () => {
      const result = await createAppointment({
        serviceId,
        barberId: barberId || undefined,
        locationId: locationId || undefined,
        startTime: selectedSlot,
      });
      if (result.error) {
        setError(result.error);
        showToast(result.error, "error");
      } else {
        showToast("Appointment confirmed!", "success");
        router.push("/dashboard/appointments");
      }
    });
  }

  function handleJoinWaitlist() {
    startTransition(async () => {
      const result = await joinWaitlist({ serviceId, preferredDate: date });
      showToast(result.error ?? "Added to the waitlist — we'll notify you if a slot opens.", result.error ? "error" : "success");
      refreshWaitlist();
    });
  }

  function handleAcceptOffer(entryId: string) {
    startTransition(async () => {
      const result = await acceptWaitlistOffer(entryId);
      showToast(result.error ?? "Slot booked from the waitlist!", result.error ? "error" : "success");
      refreshWaitlist();
      if (result.success) router.push("/dashboard/appointments");
    });
  }

  function handleLeaveWaitlist(entryId: string) {
    startTransition(async () => {
      await leaveWaitlist(entryId);
      refreshWaitlist();
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl text-white">Book an Appointment</h1>

      <GlassCard className="mt-8 space-y-6">
        {locations.length > 1 && (
          <div>
            <label className="text-xs uppercase tracking-wide text-neutral-500">Location</label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}{l.isPrimary ? " (Main)" : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="text-xs uppercase tracking-wide text-neutral-500">Service</label>
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.durationMin} min — ${s.price}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-neutral-500">Barber (optional)</label>
          <select
            value={barberId}
            onChange={(e) => setBarberId(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white"
          >
            <option value="">No preference</option>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.user.fullName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-neutral-500">Date</label>
          <input
            type="date"
            min={todayISO()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-neutral-500">Available Times</label>
          {closed ? (
            <p className="mt-3 text-sm text-neutral-500">The shop is closed on this date.</p>
          ) : slots.length === 0 ? (
            <div className="mt-3">
              <p className="text-sm text-neutral-500">No available slots on this date.</p>
              <Button variant="secondary" className="mt-3 text-sm" disabled={isPending} onClick={handleJoinWaitlist}>
                Join Waitlist for This Date
              </Button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => (
                <button
                  key={slot}
                  onClick={() => setSelectedSlot(slot)}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                    selectedSlot === slot
                      ? "border-brand-teal bg-brand-teal text-black"
                      : "border-white/10 text-neutral-300 hover:border-brand-teal hover:text-brand-teal"
                  }`}
                >
                  {format(new Date(slot), "h:mm a")}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <Button onClick={handleBook} disabled={!selectedSlot || isPending} className="w-full">
          {isPending ? "Booking…" : "Confirm Booking"}
        </Button>
      </GlassCard>

      {waitlistEntries.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm uppercase tracking-wide text-neutral-500">Your Waitlist</h2>
          <div className="mt-3 space-y-3">
            {waitlistEntries.map((entry) => (
              <GlassCard key={entry.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">{entry.service.name}</p>
                  {entry.status === "OFFERED" && entry.offeredSlot ? (
                    <p className="text-sm text-brand-teal">
                      Slot offered: {format(new Date(entry.offeredSlot), "MMM d, h:mm a")} — accept by{" "}
                      {entry.offerExpiresAt && format(new Date(entry.offerExpiresAt), "h:mm a")}
                    </p>
                  ) : (
                    <p className="text-sm text-neutral-400">Waiting for a slot to open</p>
                  )}
                </div>
                <div className="flex gap-2">
                  {entry.status === "OFFERED" && (
                    <Button className="text-xs" disabled={isPending} onClick={() => handleAcceptOffer(entry.id)}>
                      Accept
                    </Button>
                  )}
                  <Button variant="ghost" className="text-xs text-red-400" disabled={isPending} onClick={() => handleLeaveWaitlist(entry.id)}>
                    Leave
                  </Button>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
