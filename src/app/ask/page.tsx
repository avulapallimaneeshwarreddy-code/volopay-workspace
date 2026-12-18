import { AskPanel } from "@/components/ask/AskPanel";
import { PageHeader } from "@/components/ui/primitives";

export default function AskPage() {
  return (
    <>
      <PageHeader title="Ask Volopay" subtitle="Questions answered from your team's documents, with citations." />
      <AskPanel />
    </>
  );
}
