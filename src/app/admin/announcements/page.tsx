"use client";

import { useEffect, useState, useTransition } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getAnnouncements, createAnnouncement, toggleAnnouncement, deleteAnnouncement } from "./actions";

type Announcement = { id: string; title: string; message: string; type: string; isActive: boolean };

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    getAnnouncements().then((res) => setAnnouncements(res as unknown as Announcement[]));
  }
  useEffect(refresh, []);

  function handleCreate(formData: FormData) {
    startTransition(async () => {
      const result = await createAnnouncement(formData);
      setMessage(result.error ?? "Announcement posted.");
      refresh();
    });
  }

  function toggle(id: string, isActive: boolean) {
    startTransition(async () => {
      await toggleAnnouncement(id, !isActive);
      refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      await deleteAnnouncement(id);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Announcements</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {announcements.length === 0 && <p className="text-sm text-neutral-500">No announcements yet.</p>}
          {announcements.map((a) => (
            <GlassCard key={a.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-white">{a.title}</p>
                <p className="text-sm text-neutral-400">{a.message}</p>
                <p className="mt-1 text-xs text-neutral-500">{a.type} · {a.isActive ? "Active" : "Inactive"}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" className="text-xs" disabled={isPending} onClick={() => toggle(a.id, a.isActive)}>
                  {a.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button variant="ghost" className="text-xs text-red-400" disabled={isPending} onClick={() => remove(a.id)}>
                  Delete
                </Button>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard>
          <h2 className="font-display text-lg text-white">New Announcement</h2>
          <form action={handleCreate} className="mt-4 space-y-3">
            <input name="title" placeholder="Title" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <textarea name="message" placeholder="Message" required rows={3} className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <select name="type" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white">
              <option value="general">General</option>
              <option value="promotion">Promotion</option>
              <option value="holiday_hours">Holiday Hours</option>
              <option value="closure">Closure</option>
            </select>
            {message && <p className="text-sm text-brand-teal">{message}</p>}
            <Button type="submit" disabled={isPending} className="w-full text-sm">
              Post Announcement
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
