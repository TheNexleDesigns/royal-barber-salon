"use client";

import { useEffect, useState, useTransition, type ChangeEvent } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { getAllGalleryPhotos, addGalleryPhoto, deleteGalleryPhoto, reorderGalleryPhoto } from "./actions";

type Photo = { id: string; url: string; category: string | null; order: number };

export default function GalleryAdminPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  function refresh() {
    getAllGalleryPhotos().then((res) => setPhotos(res as unknown as Photo[]));
  }
  useEffect(refresh, []);

  function handleAdd(formData: FormData) {
    startTransition(async () => {
      const result = await addGalleryPhoto(formData);
      setMessage(result.error ?? "Photo added.");
      refresh();
    });
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage(null);

    try {
      const supabase = createClient();
      const path = `${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
      const { error: uploadError } = await supabase.storage.from("gallery").upload(path, file, { cacheControl: "3600" });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("gallery").getPublicUrl(path);
      const formData = new FormData();
      formData.set("url", data.publicUrl);
      const result = await addGalleryPhoto(formData);
      setMessage(result.error ?? "Photo uploaded.");
      refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function move(id: string, dir: "up" | "down") {
    startTransition(async () => {
      await reorderGalleryPhoto(id, dir);
      refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      await deleteGalleryPhoto(id);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Gallery</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Upload directly, or paste a URL if the image is already hosted elsewhere.
      </p>

      <GlassCard className="mt-6 max-w-md">
        <h2 className="font-display text-sm text-white">Upload Photo</h2>
        <input
          type="file"
          accept="image/*"
          disabled={uploading}
          onChange={handleFileUpload}
          className="mt-3 w-full text-sm text-neutral-300"
        />
        {uploading && <p className="mt-2 text-sm text-neutral-500">Uploading…</p>}
      </GlassCard>

      <GlassCard className="mt-4 max-w-md">
        <h2 className="font-display text-sm text-white">Or Add by URL</h2>
        <form action={handleAdd} className="mt-3 space-y-3">
          <input name="url" placeholder="Image URL" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
          <input name="category" placeholder="Category (optional)" className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
          {message && <p className="text-sm text-brand-teal">{message}</p>}
          <Button type="submit" disabled={isPending} className="w-full text-sm">
            Add Photo
          </Button>
        </form>
      </GlassCard>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {photos.map((photo) => (
          <div key={photo.id} className="space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={photo.category ?? ""} className="aspect-square w-full rounded-xl2 object-cover" />
            <div className="flex justify-between text-xs">
              <button onClick={() => move(photo.id, "up")} className="text-neutral-400 hover:text-brand-teal">↑</button>
              <button onClick={() => move(photo.id, "down")} className="text-neutral-400 hover:text-brand-teal">↓</button>
              <button onClick={() => remove(photo.id)} className="text-red-400 hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
