import { DeckBuilder } from "@/components/builder/DeckBuilder";
import { LibraryTabs } from "@/components/library/LibraryTabs";
import { PageHeader } from "@/components/ui/primitives";

export default function BuilderPage() {
  return (
    <>
      <LibraryTabs active="/builder" />
      <PageHeader title="Decks" subtitle="Describe what you need and Hercules builds an editable deck from the Library." />
      <DeckBuilder />
    </>
  );
}
