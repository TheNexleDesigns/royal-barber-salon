import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { getActiveServices, getGalleryPreview, getApprovedReviews, getActiveAnnouncements } from "@/lib/data/public";
import { prisma } from "@/lib/prisma";

const faqs = [
  {
    q: "Do I need an account to book?",
    a: "Yes — a quick registration with your name, phone number, and a password takes under a minute, and it's how we track your loyalty points and haircut history.",
  },
  {
    q: "What happens if I'm running late?",
    a: "Tap \"I'm Here\" when you arrive — if you miss your slot by too long it may be offered to the next customer in the queue, so try to check in close to your appointment time.",
  },
  {
    q: "Can I see who cut my hair last time and what they did?",
    a: "Yes — every visit is saved to your haircut history with the barber's notes and, when available, before/after photos.",
  },
  {
    q: "Is there a walk-in option?",
    a: "Walk-ins are welcome when the queue allows it. Booking ahead guarantees your slot.",
  },
];

export default async function Home() {
  const [services, gallery, reviews, announcements, closureSetting] = await Promise.all([
    getActiveServices(),
    getGalleryPreview(6),
    getApprovedReviews(3),
    getActiveAnnouncements(),
    prisma.setting.findUnique({ where: { key: "shop_closed" } }),
  ]);
  const isClosed = Boolean((closureSetting?.value as { closed?: boolean } | undefined)?.closed);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    name: "Royal Barber Salon",
    image: gallery[0]?.url,
    openingHours: "Mo-Su 09:00-18:00",
    priceRange: "$$",
    ...(reviews.length > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1),
        reviewCount: reviews.length,
      },
    }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <Navbar />

      {isClosed && (
        <div className="bg-red-600 px-6 py-3 text-center text-sm font-medium text-white">
          We're temporarily closed — bookings are paused. Please check back soon or contact us directly.
        </div>
      )}

      {announcements.map((a) => (
        <div key={a.id} className="bg-brand-teal/10 border-b border-brand-teal/20 px-6 py-3 text-center text-sm text-brand-teal">
          <strong>{a.title}:</strong> {a.message}
        </div>
      ))}


      {/* HERO */}
      <section className="relative overflow-hidden px-6 pt-20 pb-24 text-center">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-teal/30 bg-brand-teal/5 px-4 py-1.5 text-xs uppercase tracking-widest text-brand-teal">
            Now Booking · 9:00 AM – 6:00 PM Daily
          </div>
          <h1 className="font-display text-5xl leading-tight text-white md:text-7xl">
            Your Chair Is <span className="text-brand-teal">Reserved.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-neutral-400">
            Royal Barber Salon brings precision cuts and a premium experience to
            Trinidad — book your exact time slot, track your spot in the queue,
            and never wait around guessing.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button href="/dashboard/book" className="text-base">
              Book Your Appointment
            </Button>
            <Button href="/services" variant="secondary" className="text-base">
              View Services
            </Button>
          </div>
        </div>

        {/* Signature element: live ticket strip, evokes a barbershop number queue */}
        <div className="mx-auto mt-16 flex max-w-2xl items-center justify-center gap-3 overflow-hidden">
          {["Checked In", "Waiting", "In Service", "Completed"].map((label, i) => (
            <div
              key={label}
              className="glass-card flex flex-col items-center rounded-xl2 px-5 py-3 text-xs"
            >
              <span className="font-display text-2xl text-brand-teal">{`0${i + 1}`}</span>
              <span className="mt-1 text-neutral-400">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED SERVICES */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex items-end justify-between">
            <h2 className="font-display text-3xl text-white md:text-4xl">Featured Services</h2>
            <Link href="/services" className="text-sm text-brand-teal hover:underline">
              View all →
            </Link>
          </div>
          {services.length === 0 ? (
            <p className="text-neutral-500">
              Services will appear here once added from the admin dashboard.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {services.slice(0, 6).map((service) => (
                <GlassCard key={service.id}>
                  <h3 className="font-display text-xl text-white">{service.name}</h3>
                  <p className="mt-2 text-sm text-neutral-400">{service.description}</p>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-brand-teal">${service.price.toString()} TTD</span>
                    <span className="text-neutral-500">{service.durationMin} min</span>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SHOP OVERVIEW */}
      <section className="border-t border-white/5 bg-brand-charcoal px-6 py-20">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-3xl text-white md:text-4xl">
              A Barbershop Built for the Way You Actually Live
            </h2>
            <p className="mt-4 text-neutral-400">
              No more calling ahead or sitting around. Book a precise time slot,
              check in from your phone the moment you arrive, and watch your
              position in the queue update in real time. Every visit — every
              fade, every beard line — is saved to your profile, so your next
              cut starts exactly where the last one left off.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              ["Real-Time Queue", "See exactly where you stand"],
              ["Loyalty Rewards", "Earn points on every visit"],
              ["Haircut History", "Every cut, saved and searchable"],
              ["Smart Rebooking", "We recommend your next visit"],
            ].map(([title, sub]) => (
              <GlassCard key={title} className="text-left">
                <p className="font-display text-lg text-brand-teal">{title}</p>
                <p className="mt-1 text-xs text-neutral-500">{sub}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-10 font-display text-3xl text-white md:text-4xl">
            What Customers Are Saying
          </h2>
          {reviews.length === 0 ? (
            <p className="text-neutral-500">Reviews will appear here once customers leave feedback.</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.map((review) => (
                <GlassCard key={review.id}>
                  <div className="mb-2 text-brand-teal">{"★".repeat(review.rating)}</div>
                  <p className="text-sm text-neutral-300">{review.comment}</p>
                  <p className="mt-4 text-xs text-neutral-500">
                    — {review.customer.user.fullName}
                  </p>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* GALLERY PREVIEW */}
      <section className="border-t border-white/5 bg-brand-charcoal px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex items-end justify-between">
            <h2 className="font-display text-3xl text-white md:text-4xl">From the Chair</h2>
            <Link href="/gallery" className="text-sm text-brand-teal hover:underline">
              View gallery →
            </Link>
          </div>
          {gallery.length === 0 ? (
            <p className="text-neutral-500">Gallery photos will appear here once uploaded.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {gallery.map((photo) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={photo.id}
                  src={photo.url}
                  alt={photo.category ?? "Gallery photo"}
                  className="aspect-square rounded-xl2 object-cover"
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* HOURS */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-display text-3xl text-white">Business Hours</h2>
          <p className="mt-4 text-xl text-brand-teal">9:00 AM – 6:00 PM, Daily</p>
          <p className="mt-2 text-sm text-neutral-500">
            Holiday hours and closures are posted as announcements when applicable.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-white/5 bg-brand-charcoal px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-10 text-center font-display text-3xl text-white">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <details key={faq.q} className="glass-card rounded-xl2 p-5">
                <summary className="cursor-pointer font-medium text-white">{faq.q}</summary>
                <p className="mt-3 text-sm text-neutral-400">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="px-6 py-20 text-center">
        <h2 className="font-display text-3xl text-white">Ready When You Are</h2>
        <p className="mx-auto mt-4 max-w-md text-neutral-400">
          Questions before you book? Reach us directly or visit the contact page
          for our address and WhatsApp link.
        </p>
        <div className="mt-8">
          <Button href="/contact" variant="secondary">
            Contact Us
          </Button>
        </div>
      </section>

      <Footer />
    </>
  );
}
