"use client";

import { useEffect, useState, useTransition } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { searchCustomers, updateCustomerNotes, setCustomerRestriction, setMembershipLevel } from "./actions";

type Customer = {
  id: string;
  userId: string;
  totalVisits: number;
  loyaltyPoints: number;
  membershipLevel: string;
  noShowCount: number;
  ownerNotes: string | null;
  user: { fullName: string; phone: string; username: string; isBanned: boolean; isRestricted: boolean };
};

export default function CustomersPage() {
  const [query, setQuery] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  function refresh() {
    searchCustomers(query).then((res) => setCustomers(res as unknown as Customer[]));
  }

  useEffect(() => {
    const timeout = setTimeout(refresh, 250);
    return () => clearTimeout(timeout);
  }, [query]);

  function selectCustomer(c: Customer) {
    setSelected(c);
    setNotes(c.ownerNotes ?? "");
  }

  function saveNotes() {
    if (!selected) return;
    startTransition(async () => {
      await updateCustomerNotes(selected.id, notes);
      refresh();
    });
  }

  function toggleRestriction(field: "isBanned" | "isRestricted") {
    if (!selected) return;
    startTransition(async () => {
      await setCustomerRestriction(selected.userId, field, !selected.user[field]);
      refresh();
    });
  }

  function changeMembership(level: string) {
    if (!selected) return;
    startTransition(async () => {
      await setMembershipLevel(selected.id, level);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Customers</h1>

      <input
        placeholder="Search by name, phone, or username"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mt-6 w-full max-w-md rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white"
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-2">
          {customers.map((c) => (
            <GlassCard
              key={c.id}
              className={`cursor-pointer ${selected?.id === c.id ? "border border-brand-teal" : ""}`}
              onClick={() => selectCustomer(c)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">
                    {c.user.fullName} {c.user.isBanned && <span className="text-red-400">(Banned)</span>}
                  </p>
                  <p className="text-sm text-neutral-400">{c.user.phone} · @{c.user.username}</p>
                </div>
                <div className="text-right text-xs text-neutral-500">
                  <p>{c.totalVisits} visits</p>
                  <p>{c.loyaltyPoints} pts · {c.membershipLevel}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard>
          {!selected ? (
            <p className="text-sm text-neutral-500">Select a customer to view and edit details.</p>
          ) : (
            <div>
              <h2 className="font-display text-lg text-white">{selected.user.fullName}</h2>
              <p className="mt-1 text-sm text-neutral-400">{selected.user.phone}</p>
              <p className="mt-1 text-xs text-neutral-500">No-shows: {selected.noShowCount}</p>

              <label className="mt-4 block text-xs uppercase text-neutral-500">Membership Level</label>
              <select
                defaultValue={selected.membershipLevel}
                onChange={(e) => changeMembership(e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
              >
                {["STANDARD", "BRONZE", "SILVER", "GOLD", "VIP"].map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>

              <label className="mt-4 block text-xs uppercase text-neutral-500">Owner Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
              />
              <Button disabled={isPending} onClick={saveNotes} className="mt-2 w-full text-sm">
                Save Notes
              </Button>

              <div className="mt-6 flex gap-2">
                <Button
                  variant="secondary"
                  className="flex-1 text-xs"
                  disabled={isPending}
                  onClick={() => toggleRestriction("isRestricted")}
                >
                  {selected.user.isRestricted ? "Remove Restriction" : "Restrict"}
                </Button>
                <Button
                  variant="ghost"
                  className="flex-1 text-xs text-red-400"
                  disabled={isPending}
                  onClick={() => toggleRestriction("isBanned")}
                >
                  {selected.user.isBanned ? "Unban" : "Ban"}
                </Button>
              </div>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
