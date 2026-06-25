import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { getActiveServices } from "@/lib/data/public";

export default async function ServicesPage() {
  const services = await getActiveServices();

  const byCategory = services.reduce<Record<string, typeof services>>((acc, service) => {
    (acc[service.category] ??= []).push(service);
    return acc;
  }, {});

  return (
    <>
      <Navbar />
      <section className="px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <h1 className="font-display text-4xl text-white md:text-5xl">Services & Pricing</h1>
          <p className="mt-4 max-w-xl text-neutral-400">
            Every appointment slot is sized to the service's duration, so the
            time you book is the time you get.
          </p>

          {Object.keys(byCategory).length === 0 ? (
            <p className="mt-12 text-neutral-500">
              Services will appear here once they're added from the admin dashboard.
            </p>
          ) : (
            Object.entries(byCategory).map(([category, items]) => (
              <div key={category} className="mt-12">
                <h2 className="font-display text-2xl text-brand-teal">{category}</h2>
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  {items.map((service) => (
                    <GlassCard key={service.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-white">{service.name}</p>
                        <p className="mt-1 text-sm text-neutral-400">{service.description}</p>
                        <p className="mt-2 text-xs text-neutral-500">{service.durationMin} min</p>
                      </div>
                      <p className="font-display text-xl text-brand-teal">
                        ${service.price.toString()}
                      </p>
                    </GlassCard>
                  ))}
                </div>
              </div>
            ))
          )}

          <div className="mt-16 text-center">
            <Button href="/dashboard/book">Book an Appointment</Button>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
