"use client";

import { useEffect, useState, useTransition } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getInventory, addInventoryItem, adjustInventoryQuantity, deleteInventoryItem } from "./actions";

type Item = { id: string; name: string; category: string; quantity: number; lowStockAt: number };

export default function InventoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    getInventory().then((res) => setItems(res as unknown as Item[]));
  }
  useEffect(refresh, []);

  function handleAdd(formData: FormData) {
    startTransition(async () => {
      const result = await addInventoryItem(formData);
      setMessage(result.error ?? "Item added.");
      refresh();
    });
  }

  function adjust(id: string, delta: number) {
    startTransition(async () => {
      await adjustInventoryQuantity(id, delta);
      refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      await deleteInventoryItem(id);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Inventory</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.length === 0 && <p className="text-sm text-neutral-500">No inventory items yet.</p>}
          {items.map((item) => (
            <GlassCard
              key={item.id}
              className={`flex items-center justify-between ${item.quantity <= item.lowStockAt ? "border-l-4 border-red-500" : ""}`}
            >
              <div>
                <p className="font-medium text-white">{item.name}</p>
                <p className="text-sm text-neutral-400">{item.category}</p>
                {item.quantity <= item.lowStockAt && <p className="text-xs text-red-400">Low stock</p>}
              </div>
              <div className="flex items-center gap-3">
                <Button variant="ghost" className="px-2 text-sm" disabled={isPending} onClick={() => adjust(item.id, -1)}>
                  −
                </Button>
                <span className="w-8 text-center text-white">{item.quantity}</span>
                <Button variant="ghost" className="px-2 text-sm" disabled={isPending} onClick={() => adjust(item.id, 1)}>
                  +
                </Button>
                <Button variant="ghost" className="text-xs text-red-400" disabled={isPending} onClick={() => remove(item.id)}>
                  Remove
                </Button>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard>
          <h2 className="font-display text-lg text-white">Add Item</h2>
          <form action={handleAdd} className="mt-4 space-y-3">
            <input name="name" placeholder="Item name" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <select name="category" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white">
              {["Clippers", "Blades", "Hair Products", "Cleaning Supplies", "Towels"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input name="quantity" type="number" min={0} defaultValue={10} placeholder="Quantity" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            <input name="lowStockAt" type="number" min={0} defaultValue={5} placeholder="Low stock alert at" required className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white" />
            {message && <p className="text-sm text-brand-teal">{message}</p>}
            <Button type="submit" disabled={isPending} className="w-full text-sm">
              Add Item
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
