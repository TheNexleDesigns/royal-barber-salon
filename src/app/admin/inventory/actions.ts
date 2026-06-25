"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getInventory() {
  await requireStaff();
  return prisma.inventoryItem.findMany({ orderBy: { name: "asc" } });
}

const ItemSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  quantity: z.coerce.number().int().min(0),
  lowStockAt: z.coerce.number().int().min(0),
});

export async function addInventoryItem(formData: FormData) {
  const parsed = ItemSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    quantity: formData.get("quantity"),
    lowStockAt: formData.get("lowStockAt"),
  });
  if (!parsed.success) return { error: "Please check the item details." };

  await requireStaff();
  const location = await prisma.location.findFirstOrThrow({ where: { isActive: true } });
  await prisma.inventoryItem.create({ data: { ...parsed.data, locationId: location.id } });
  return { success: true };
}

export async function adjustInventoryQuantity(id: string, delta: number) {
  await requireStaff();
  const item = await prisma.inventoryItem.findUniqueOrThrow({ where: { id } });
  const quantity = Math.max(0, item.quantity + delta);
  await prisma.inventoryItem.update({ where: { id }, data: { quantity } });
  return { success: true };
}

export async function deleteInventoryItem(id: string) {
  await requireStaff();
  await prisma.inventoryItem.delete({ where: { id } });
  return { success: true };
}
