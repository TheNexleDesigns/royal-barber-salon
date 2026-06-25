"use server";

import { z } from "zod";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

const ProfileSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(7),
});

export async function updateProfile(formData: FormData) {
  const parsed = ProfileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) return { error: "Please check your details and try again." };

  const customer = await requireCustomer();
  await prisma.user.update({
    where: { id: customer.userId },
    data: parsed.data,
  });

  return { success: true };
}

const PasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function changePassword(formData: FormData) {
  const parsed = PasswordSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await requireCustomer();
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message };

  return { success: true };
}
