"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export async function signOut() {
  await createClient().auth.signOut();
}

/** Supabase mode: ends the session and returns to /login. `label` distinguishes sign out vs switch account. */
export function SignOutButton({ label = "Sign out" }: { label?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await signOut();
        router.push("/login");
        router.refresh();
      }}
      className="whitespace-nowrap rounded-full bg-black/[0.06] px-3.5 py-1.5 text-sm font-medium text-[#1d1d1f] transition-colors hover:bg-black/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo"
    >
      {label}
    </button>
  );
}
