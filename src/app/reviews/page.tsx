import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { getApprovedReviews } from "@/lib/data/public";

export default async function ReviewsPage() {
  const reviews = await getApprovedReviews();

  return (
    <>
      <Navbar />
      <section className="px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-end justify-between">
            <h1 className="font-display text-4xl text-white md:text-5xl">Reviews</h1>
            <Button href="/dashboard" variant="secondary" className="hidden sm:flex">
              Leave a Review
            </Button>
          </div>

          {reviews.length === 0 ? (
            <p className="mt-12 text-neutral-500">
              No reviews yet — be the first to leave one after your visit.
            </p>
          ) : (
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {reviews.map((review) => (
                <GlassCard key={review.id}>
                  <div className="mb-2 text-brand-teal">{"★".repeat(review.rating)}</div>
                  <p className="text-sm text-neutral-300">{review.comment}</p>
                  <p className="mt-4 text-xs text-neutral-500">— {review.customer.user.fullName}</p>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}
