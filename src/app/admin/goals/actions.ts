"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function getGoalsWithProgress() {
  await requireStaff();
  const goals = await prisma.goal.findMany({ orderBy: { periodEnd: "desc" } });

  const withProgress = await Promise.all(
    goals.map(async (goal) => {
      let current = 0;
      if (goal.type === "revenue") {
        const result = await prisma.payment.aggregate({
          where: { paidAt: { gte: goal.periodStart, lte: goal.periodEnd }, status: { in: ["PAID", "DEPOSIT_PAID"] } },
          _sum: { amount: true },
        });
        current = Number(result._sum.amount ?? 0);
      } else if (goal.type === "customers") {
        current = await prisma.customer.count({
          where: { registrationDate: { gte: goal.periodStart, lte: goal.periodEnd } },
        });
      } else if (goal.type === "appointments") {
        current = await prisma.appointment.count({
          where: { status: "COMPLETED", startTime: { gte: goal.periodStart, lte: goal.periodEnd } },
        });
      }

      return {
        id: goal.id,
        type: goal.type,
        target: goal.target.toString(),
        current,
        periodStart: goal.periodStart,
        periodEnd: goal.periodEnd,
        progressPct: Math.min(100, Math.round((current / Number(goal.target)) * 100)),
      };
    })
  );

  return withProgress;
}

const GoalSchema = z.object({
  type: z.enum(["revenue", "customers", "appointments"]),
  target: z.coerce.number().positive(),
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
});

export async function createGoal(formData: FormData) {
  const parsed = GoalSchema.safeParse({
    type: formData.get("type"),
    target: formData.get("target"),
    periodStart: formData.get("periodStart"),
    periodEnd: formData.get("periodEnd"),
  });
  if (!parsed.success) return { error: "Please check the goal details." };

  await requireStaff();
  await prisma.goal.create({ data: parsed.data });
  return { success: true };
}

export async function deleteGoal(id: string) {
  await requireStaff();
  await prisma.goal.delete({ where: { id } });
  return { success: true };
}
