import { DeckBuilder } from "@/components/builder/DeckBuilder";
import { LibraryTabs } from "@/components/library/LibraryTabs";
import { PageHeader } from "@/components/ui/primitives";

export default function BuilderPage() {
  return (
    <>
      <LibraryTabs active="/builder" />
      <PageHeader title="Deck Builder" subtitle="Turn approved sources into an outline, then export." />
      <DeckBuilder />
    </>
  );
}
