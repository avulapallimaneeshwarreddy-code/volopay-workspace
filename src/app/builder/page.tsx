import { DeckBuilder } from "@/components/builder/DeckBuilder";
import { PageHeader } from "@/components/ui/primitives";

export default function BuilderPage() {
  return (
    <>
      <PageHeader title="Deck Builder" subtitle="Turn approved sources into an outline, then export." />
      <DeckBuilder />
    </>
  );
}
