export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-black px-6 py-10 text-sm text-neutral-500">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 md:flex-row">
        <p>© {new Date().getFullYear()} Royal Barber Salon. All rights reserved.</p>
        <p>9:00 AM – 6:00 PM, daily</p>
      </div>
    </footer>
  );
}
