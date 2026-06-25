import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function getCurrentUser() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return prisma.user.findUnique({ where: { id: data.user.id } });
}

export async function requireCustomer() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: user.id },
    include: { user: true, favoriteService: true, preferredBarber: true, badges: { include: { badge: true } } },
  });

  if (!customer) redirect("/login");
  return customer;
}

export async function requireStaff() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "OWNER" && user.role !== "SUPER_ADMIN" && user.role !== "BARBER") {
    redirect("/dashboard");
  }
  return user;
}
