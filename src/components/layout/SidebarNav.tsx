"use client";

import { useState } from "react";
import Link from "next/link";

export function SidebarNav({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-sm text-neutral-300 md:hidden"
      >
        Menu
        <span className={`transition-transform ${open ? "rotate-180" : ""}`}>⌄</span>
      </button>

      <nav className={`mt-3 flex-col gap-1 md:mt-10 md:flex ${open ? "flex" : "hidden"}`}>
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-neutral-300 transition-colors hover:bg-brand-teal/10 hover:text-brand-teal"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
