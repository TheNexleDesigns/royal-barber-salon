"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getGoalsWithProgress, createGoal, deleteGoal } from "./actions";

type Goal = {
  id: string;
  type: string;
  target: string;
  current: number;
  periodStart: string;
  periodEnd: string;
  progressPct: number;
};

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    getGoalsWithProgress().then((res) => setGoals(res as unknown as Goal[]));
  }
  useEffect(refresh, []);

  function handleCreate(formData: FormData) {
    startTransition(async () => {
      const result = await createGoal(formData);
      setMessage(result.error ?? "Goal created.");
      refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      await deleteGoal(id);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Goals</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {goals.length === 0 && <p className="text-sm text-neutral-500">No goals set yet.</p>}
          {goals.map((g) => (
            <GlassCard key={g.id}>
              <div className="flex items-center justify-between">
                <p className="font-medium capitalize text-white">{g.type} Goal</p>
                <button onClick={() => remove(g.id)} className="text-xs text-red-400 hover:underline">Delete</button>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                {format(new Date(g.periodStart), "MMM d")} – {format(new Date(g.periodEnd), "MMM d, yyyy")}
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-brand-teal" style={{ width: `${g.progressPct}%` }} />
              </div>
              <p className="mt-2 text-sm text-neutral-400">
                {g.type === "revenue" ? `$${g.current}` : g.current} of {g.type === "revenue" ? `$${g.target}` : g.target}{" "}
                ({g.progressPct}%)
              </p>
            </GlassCard>
          ))}
        </div>

        <GlassCard>
          <h2 className="font-display text-lg text-white">New Goal</h2>
          <form action={handleCreate} className="mt-4 space-y-3">
            <select name="type" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white">
              <option value="revenue">Revenue</option>
              <option value="customers">New Customers</option>
              <option value="appointments">Completed Appointments</option>
            </select>
            <input name="target" type="number" min={1} placeholder="Target" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <input name="periodStart" type="date" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <input name="periodEnd" type="date" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            {message && <p className="text-sm text-brand-teal">{message}</p>}
            <Button type="submit" disabled={isPending} className="w-full text-sm">
              Create Goal
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
