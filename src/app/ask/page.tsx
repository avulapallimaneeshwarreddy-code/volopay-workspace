import { AskPanel } from "@/components/ask/AskPanel";
import { LibraryTabs } from "@/components/library/LibraryTabs";
import { PageHeader } from "@/components/ui/primitives";

export default function AskPage() {
  return (
    <>
      <LibraryTabs active="/ask" />
      <PageHeader title="Ask Hercules" subtitle="Questions answered from your team's documents, with citations." />
      <AskPanel />
    </>
  );
}
