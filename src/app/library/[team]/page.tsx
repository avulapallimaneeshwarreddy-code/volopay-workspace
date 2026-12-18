import { notFound } from "next/navigation";
import { LIBRARIES, type Library } from "@/contracts";
import { LibraryTabs } from "@/components/library/LibraryTabs";
import { LibraryView } from "@/components/library/LibraryView";

const TITLES: Partial<Record<Library, string>> = { product: "Product Hub", design: "Design Library" };

export default async function LibraryPage({ params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  if (!(LIBRARIES as readonly string[]).includes(team)) notFound();
  const lib = team as Library;
  return (
    <>
      <LibraryTabs active={`/library/${lib}`} />
      <LibraryView
        team={lib}
        title={TITLES[lib] ?? `${lib[0].toUpperCase()}${lib.slice(1)} library`}
        subtitle="Team assets, tags and publish state."
      />
    </>
  );
}
