"use client";

import { useEffect, useState, useTransition } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getLocations, addLocation, setPrimaryLocation, toggleLocationActive } from "./actions";

type Location = { id: string; name: string; address: string; phone: string; isPrimary: boolean; isActive: boolean };

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    getLocations().then((res) => setLocations(res as unknown as Location[]));
  }
  useEffect(refresh, []);

  function handleAdd(formData: FormData) {
    startTransition(async () => {
      const result = await addLocation(formData);
      setMessage(result.error ?? "Location added.");
      refresh();
    });
  }

  function makePrimary(id: string) {
    startTransition(async () => {
      await setPrimaryLocation(id);
      refresh();
    });
  }

  function toggleActive(id: string, isActive: boolean) {
    startTransition(async () => {
      await toggleLocationActive(id, !isActive);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Locations</h1>
      <p className="mt-1 text-sm text-neutral-500">
        New bookings are taken against the primary location. Add more locations here as you expand.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {locations.map((loc) => (
            <GlassCard key={loc.id} className={`flex items-center justify-between ${loc.isPrimary ? "border border-brand-teal" : ""}`}>
              <div>
                <p className="font-medium text-white">{loc.name} {loc.isPrimary && <span className="text-brand-teal">(Primary)</span>}</p>
                <p className="text-sm text-neutral-400">{loc.address}</p>
                <p className="text-xs text-neutral-500">{loc.phone}</p>
              </div>
              <div className="flex gap-2">
                {!loc.isPrimary && (
                  <Button variant="secondary" className="text-xs" disabled={isPending} onClick={() => makePrimary(loc.id)}>
                    Make Primary
                  </Button>
                )}
                <Button variant="ghost" className="text-xs" disabled={isPending} onClick={() => toggleActive(loc.id, loc.isActive)}>
                  {loc.isActive ? "Active" : "Inactive"}
                </Button>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard>
          <h2 className="font-display text-lg text-white">Add Location</h2>
          <form action={handleAdd} className="mt-4 space-y-3">
            <input name="name" placeholder="Location name" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <input name="address" placeholder="Address" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <input name="phone" placeholder="Phone" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <div className="flex gap-2">
              <input name="openTime" type="time" defaultValue="09:00" className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
              <input name="closeTime" type="time" defaultValue="18:00" className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            </div>
            {message && <p className="text-sm text-brand-teal">{message}</p>}
            <Button type="submit" disabled={isPending} className="w-full text-sm">
              Add Location
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
