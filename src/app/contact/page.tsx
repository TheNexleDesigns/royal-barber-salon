import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <section className="px-6 py-20">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-display text-4xl text-white md:text-5xl">Contact Us</h1>
          <p className="mt-4 max-w-xl text-neutral-400">
            Have a question before you book? Reach out directly — we're quick to respond.
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            <GlassCard>
              <p className="font-display text-lg text-brand-teal">Phone & WhatsApp</p>
              <p className="mt-2 text-sm text-neutral-400">+1 (868) 000-0000</p>
              <Button
                href="https://wa.me/18680000000"
                variant="secondary"
                className="mt-4 text-sm"
              >
                Message on WhatsApp
              </Button>
            </GlassCard>
            <GlassCard>
              <p className="font-display text-lg text-brand-teal">Location</p>
              <p className="mt-2 text-sm text-neutral-400">
                Update with your real shop address once available.
              </p>
            </GlassCard>
            <GlassCard>
              <p className="font-display text-lg text-brand-teal">Hours</p>
              <p className="mt-2 text-sm text-neutral-400">9:00 AM – 6:00 PM, Daily</p>
            </GlassCard>
            <GlassCard>
              <p className="font-display text-lg text-brand-teal">Instagram</p>
              <p className="mt-2 text-sm text-neutral-400">@royalbarbersalon</p>
            </GlassCard>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
