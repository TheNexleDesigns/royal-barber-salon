"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { loginCustomer } from "./actions";

const inputClasses =
  "w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-neutral-600 focus:border-brand-teal focus:outline-none";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await loginCustomer(formData);
      if (result.error) {
        setError(result.error);
      } else {
        router.push(result.role === "OWNER" || result.role === "SUPER_ADMIN" ? "/admin" : "/dashboard");
      }
    });
  }

  return (
    <>
      <Navbar />
      <section className="flex justify-center px-6 py-20">
        <GlassCard className="w-full max-w-md">
          <h1 className="font-display text-2xl text-white">Welcome Back</h1>
          <p className="mt-2 text-sm text-neutral-400">Log in to manage your appointments.</p>

          <form action={handleSubmit} className="mt-8 space-y-4">
            <input
              name="identifier"
              placeholder="Username or phone number"
              required
              className={inputClasses}
            />
            <input
              name="password"
              type="password"
              placeholder="Password"
              required
              className={inputClasses}
            />

            {error && <p className="text-sm text-red-400">{error}</p>}

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Logging in…" : "Log In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-neutral-500">
            New here?{" "}
            <Link href="/register" className="text-brand-teal hover:underline">
              Create an account
            </Link>
          </p>
        </GlassCard>
      </section>
      <Footer />
    </>
  );
}
