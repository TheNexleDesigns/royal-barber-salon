"use server";

import { z } from "zod";
import { nanoid } from "nanoid";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const RegisterSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .regex(/^[a-z0-9_]+$/i, "Letters, numbers, and underscores only"),
  phone: z.string().min(7, "Enter a valid phone number"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  referralCode: z.string().optional(),
});

export async function registerCustomer(formData: FormData) {
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rate = checkRateLimit(`register:${ip}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return { error: `Too many registration attempts. Try again in ${rate.retryAfterSeconds}s.` };
  }

  const parsed = RegisterSchema.safeParse({
    fullName: formData.get("fullName"),
    username: formData.get("username"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    referralCode: formData.get("referralCode") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { fullName, username, phone, password, referralCode } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { phone }] },
  });
  if (existing) {
    return { error: "An account with that username or phone number already exists." };
  }

  // Supabase Auth needs an email identity — we synthesize one from the phone
  // number so customers can sign in with just a username/phone + password
  // from the UI, while Supabase still has a unique email under the hood.
  const syntheticEmail = `${username.toLowerCase()}@customers.royalbarbersalon.app`;

  const supabase = createClient();
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: syntheticEmail,
    password,
    options: {
      data: { full_name: fullName, username, phone, role: "CUSTOMER" },
    },
  });

  if (signUpError || !signUpData.user) {
    return { error: signUpError?.message ?? "Could not create account." };
  }

  const userId = signUpData.user.id;

  // Set app_metadata.role via the service-role client so RLS/middleware role
  // checks work immediately (user-supplied metadata above is user_metadata,
  // which a malicious client could otherwise tamper with).
  const service = createServiceClient();
  await service.auth.admin.updateUserById(userId, {
    app_metadata: { role: "CUSTOMER" },
  });

  const newReferralCode = nanoid(8).toUpperCase();

  await prisma.user.create({
    data: {
      id: userId,
      email: syntheticEmail,
      username,
      fullName,
      phone,
      role: "CUSTOMER",
      customer: {
        create: {
          referralCode: newReferralCode,
        },
      },
    },
  });

  if (referralCode) {
    const referrer = await prisma.customer.findUnique({ where: { referralCode: referralCode.toUpperCase() } });
    const newCustomer = await prisma.customer.findUnique({ where: { userId } });
    if (referrer && newCustomer && referrer.id !== newCustomer.id) {
      await prisma.referral.create({
        data: { referrerId: referrer.id, refereeId: newCustomer.id, code: referralCode.toUpperCase() },
      });
    }
  }

  return { success: true };
}
