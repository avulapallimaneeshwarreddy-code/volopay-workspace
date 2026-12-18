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
      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      {label}
    </button>
  );
}
