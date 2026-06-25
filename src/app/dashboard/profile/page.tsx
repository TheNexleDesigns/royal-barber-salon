"use client";

import { useState, useTransition } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { updateProfile, changePassword } from "./actions";

const inputClasses =
  "w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-neutral-600 focus:border-brand-teal focus:outline-none";

export default function ProfilePage() {
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleProfile(formData: FormData) {
    startTransition(async () => {
      const result = await updateProfile(formData);
      setProfileMessage(result.error ?? "Profile updated.");
    });
  }

  function handlePassword(formData: FormData) {
    startTransition(async () => {
      const result = await changePassword(formData);
      setPasswordMessage(result.error ?? "Password changed.");
    });
  }

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <h1 className="font-display text-3xl text-white">Profile</h1>

      <GlassCard>
        <h2 className="font-display text-lg text-white">Edit Details</h2>
        <form action={handleProfile} className="mt-4 space-y-4">
          <input name="fullName" placeholder="Full name" required className={inputClasses} />
          <input name="phone" placeholder="Phone number" required className={inputClasses} />
          {profileMessage && <p className="text-sm text-brand-teal">{profileMessage}</p>}
          <Button type="submit" disabled={isPending} className="w-full">
            Save Changes
          </Button>
        </form>
      </GlassCard>

      <GlassCard>
        <h2 className="font-display text-lg text-white">Change Password</h2>
        <form action={handlePassword} className="mt-4 space-y-4">
          <input
            name="password"
            type="password"
            placeholder="New password (min. 8 characters)"
            minLength={8}
            required
            className={inputClasses}
          />
          {passwordMessage && <p className="text-sm text-brand-teal">{passwordMessage}</p>}
          <Button type="submit" disabled={isPending} className="w-full">
            Update Password
          </Button>
        </form>
      </GlassCard>
    </div>
  );
}
