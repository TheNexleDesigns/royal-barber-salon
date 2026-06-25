import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { NotificationBell } from "@/components/layout/NotificationBell";

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/book", label: "Book Appointment" },
  { href: "/dashboard/appointments", label: "My Appointments" },
  { href: "/dashboard/rewards", label: "Rewards & Referrals" },
  { href: "/dashboard/receipts", label: "Receipts" },
  { href: "/dashboard/profile", label: "Profile" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const customer = await requireCustomer();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-white/5 bg-brand-charcoal px-6 py-8 md:w-64 md:border-b-0 md:border-r">
        <Link href="/" className="font-display text-lg text-brand-teal">
          Royal Barber Salon
        </Link>
        <p className="mt-1 text-xs text-neutral-500">Hi, {customer.user.fullName.split(" ")[0]}</p>

        <div className="mt-6 md:mt-10">
          <SidebarNav links={links} />
        </div>
      </aside>

      <main className="flex-1 bg-black px-6 py-10 md:px-10">
        <div className="mb-6 flex justify-end">
          <NotificationBell />
        </div>
        {children}
      </main>
    </div>
  );
}
