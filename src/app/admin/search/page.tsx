"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { globalSearch } from "./actions";

type Results = Awaited<ReturnType<typeof globalSearch>>;

const empty: Results = { customers: [], appointments: [], payments: [], services: [], reviews: [], inventory: [] };

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Results>(empty);
  const [, startTransition] = useTransition();

  function handleChange(value: string) {
    setQuery(value);
    startTransition(async () => {
      const res = await globalSearch(value);
      setResults(res);
    });
  }

  const sections: { title: string; items: { key: string; label: string }[] }[] = [
    { title: "Customers", items: results.customers.map((c) => ({ key: c.id, label: `${c.user.fullName} — ${c.user.phone}` })) },
    {
      title: "Appointments",
      items: results.appointments.map((a) => ({
        key: a.id,
        label: `${a.customer.user.fullName} — ${a.service.name} — ${format(new Date(a.startTime), "MMM d, h:mm a")} (${a.status})`,
      })),
    },
    { title: "Payments", items: results.payments.map((p) => ({ key: p.id, label: `${p.receiptNumber} — $${p.amount} — ${p.status}` })) },
    { title: "Services", items: results.services.map((s) => ({ key: s.id, label: `${s.name} (${s.category})` })) },
    { title: "Reviews", items: results.reviews.map((r) => ({ key: r.id, label: `${"★".repeat(r.rating)} ${r.comment ?? ""}` })) },
    { title: "Inventory", items: results.inventory.map((i) => ({ key: i.id, label: `${i.name} — ${i.quantity} in stock` })) },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Global Search</h1>
      <input
        autoFocus
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Search customers, appointments, payments, services, reviews, inventory…"
        className="mt-6 w-full max-w-xl rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white"
      />

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {sections.map((section) => (
          <GlassCard key={section.title}>
            <h2 className="font-display text-sm uppercase text-brand-teal">{section.title}</h2>
            <div className="mt-3 space-y-1 text-sm text-neutral-300">
              {section.items.length === 0 ? (
                <p className="text-neutral-500">{query.trim().length < 2 ? "Type to search." : "No matches."}</p>
              ) : (
                section.items.map((item) => <p key={item.key}>{item.label}</p>)
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
