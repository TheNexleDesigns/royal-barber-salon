import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { GlassCard } from "@/components/ui/GlassCard";

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <section className="px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-display text-4xl text-white md:text-5xl">About Royal Barber Salon</h1>
          <p className="mt-6 text-neutral-400">
            Royal Barber Salon was built on a simple idea: a great haircut
            shouldn't come with a guessing game. We combine precision barbering
            with a booking experience that respects your time — real time
            slots, a live queue, and a record of every cut so your barber
            always knows exactly what you like.
          </p>
          <p className="mt-4 text-neutral-400">
            Whether you're after a clean low fade, a sharp beard line-up, or
            full premium grooming, our chair is reserved for you the moment
            you book.
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {[
              ["Precision", "Every cut measured, every line intentional."],
              ["Consistency", "Your history travels with you, visit to visit."],
              ["Respect for Time", "Book a slot, not a guess."],
            ].map(([title, sub]) => (
              <GlassCard key={title}>
                <p className="font-display text-lg text-brand-teal">{title}</p>
                <p className="mt-2 text-sm text-neutral-400">{sub}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
