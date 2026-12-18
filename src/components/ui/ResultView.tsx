import type { ReactNode } from "react";
import type { ClientResult } from "@/components/lib/envelope";
import { ErrorNote, FixtureNotice, Loading } from "./primitives";

/** Renders loading / error / data for a ClientResult. */
export function ResultView<T>({
  loading,
  result,
  children,
}: {
  loading: boolean;
  result: ClientResult<T> | undefined;
  children: (data: T) => ReactNode;
}) {
  if (loading) return <Loading />;
  if (!result) return <ErrorNote message="Could not load this. Check your connection and refresh the page." />;
  if (!result.ok) {
    const { code, message } = result.error;
    const text =
      code === "forbidden" || code === "not_found"
        ? "You do not have access to this, or it does not exist."
        : code === "unauthenticated"
          ? "Please sign in to continue."
          : message;
    return <ErrorNote message={text} />;
  }
  return (
    <>
      <FixtureNotice show={result.fixture} />
      {children(result.data)}
    </>
  );
}
