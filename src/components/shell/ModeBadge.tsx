"use client";
import { useStatus } from "@/components/lib/status";

export function ModeBadge() {
  const status = useStatus();
  if (!status) return null;
  const test = status.mailProvider === "test_sink";
  return (
    <span
      data-testid="mode-badge"
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        test ? "bg-amber-100 text-amber-900" : "bg-green-100 text-green-900"
      }`}
    >
      {test ? "Test mode: email goes to a test sink" : "Live email"}
    </span>
  );
}
