"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const LoginSchema = z.object({
  identifier: z.string().min(1, "Enter your username or phone number"),
  password: z.string().min(1, "Enter your password"),
});

export async function loginCustomer(formData: FormData) {
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rate = checkRateLimit(`login:${ip}`, 10, 5 * 60 * 1000);
  if (!rate.allowed) {
    return { error: `Too many login attempts. Try again in ${rate.retryAfterSeconds}s.` };
  }

  const parsed = LoginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { identifier, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: { OR: [{ username: identifier }, { phone: identifier }] },
  });

  if (!user || !user.email) {
    return { error: "No account found with that username or phone number." };
  }
  if (user.isBanned) {
    return { error: "This account has been restricted. Contact the shop for help." };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: user.email,
    password,
  });

  if (error) {
    return { error: "Incorrect password." };
  }

  return { success: true, role: user.role };
}
