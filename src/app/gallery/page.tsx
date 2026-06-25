import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { prisma } from "@/lib/prisma";

export default async function GalleryPage() {
  const photos = await prisma.galleryPhoto.findMany({ orderBy: { order: "asc" } });

  return (
    <>
      <Navbar />
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-display text-4xl text-white md:text-5xl">Gallery</h1>
          <p className="mt-4 max-w-xl text-neutral-400">
            A look at the work — fades, beard line-ups, and everything in between.
          </p>

          {photos.length === 0 ? (
            <p className="mt-12 text-neutral-500">
              Photos will appear here once uploaded from the admin dashboard.
            </p>
          ) : (
            <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {photos.map((photo) => (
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
      <Footer />
    </>
  );
}
