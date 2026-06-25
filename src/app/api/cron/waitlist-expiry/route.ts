import { NextResponse } from "next/server";
import { expireStaleWaitlistOffers } from "@/lib/waitlist";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const expiredCount = await expireStaleWaitlistOffers();
  return NextResponse.json({ expired: expiredCount });
}
