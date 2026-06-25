"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { getAllReviews, setReviewStatus, deleteReview } from "./actions";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  status: string;
  createdAt: string;
  customer: { user: { fullName: string } };
};

export default function ReviewsAdminPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isPending, startTransition] = useTransition();

  function refresh() {
    getAllReviews().then((res) => setReviews(res as unknown as Review[]));
  }
  useEffect(refresh, []);

  function updateStatus(id: string, status: "APPROVED" | "HIDDEN") {
    startTransition(async () => {
      await setReviewStatus(id, status);
      refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      await deleteReview(id);
      refresh();
    });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-white">Reviews</h1>

      <div className="mt-8 space-y-3">
        {reviews.length === 0 && <p className="text-sm text-neutral-500">No reviews submitted yet.</p>}
        {reviews.map((r) => (
          <GlassCard key={r.id} className="flex items-center justify-between">
            <div>
              <div className="text-brand-teal">{"★".repeat(r.rating)}</div>
              <p className="mt-1 text-sm text-neutral-300">{r.comment}</p>
              <p className="mt-1 text-xs text-neutral-500">
                {r.customer.user.fullName} · {format(new Date(r.createdAt), "MMM d")} · {r.status}
              </p>
            </div>
            <div className="flex gap-2">
              {r.status !== "APPROVED" && (
                <Button variant="secondary" className="text-xs" disabled={isPending} onClick={() => updateStatus(r.id, "APPROVED")}>
                  Approve
                </Button>
              )}
              {r.status !== "HIDDEN" && (
                <Button variant="ghost" className="text-xs" disabled={isPending} onClick={() => updateStatus(r.id, "HIDDEN")}>
                  Hide
                </Button>
              )}
              <Button variant="ghost" className="text-xs text-red-400" disabled={isPending} onClick={() => remove(r.id)}>
                Delete
              </Button>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
