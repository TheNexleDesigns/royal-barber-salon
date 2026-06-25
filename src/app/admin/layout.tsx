import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { NotificationBell } from "@/components/layout/NotificationBell";

const links = [
  { href: "/admin", label: "Command Center" },
  { href: "/admin/queue", label: "Live Queue" },
  { href: "/admin/appointments", label: "Appointments" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/barbers", label: "Barbers" },
  { href: "/admin/locations", label: "Locations" },
  { href: "/admin/search", label: "Global Search" },
  { href: "/admin/audit-log", label: "Audit Log" },
  { href: "/admin/goals", label: "Goals" },
  { href: "/admin/settings", label: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-white/5 bg-brand-charcoal px-6 py-8 md:w-64 md:border-b-0 md:border-r">
        <Link href="/" className="font-display text-lg text-brand-teal">
          Royal Barber Salon
        </Link>
        <p className="mt-1 text-xs text-neutral-500">Staff: {user.fullName}</p>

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
