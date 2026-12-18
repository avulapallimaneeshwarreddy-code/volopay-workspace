import { MailTestCard } from "@/components/shell/MailTestCard";

export default function MailPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-4xl font-semibold tracking-[-0.04em] md:text-5xl">Mail</h1>
      <MailTestCard />
    </div>
  );
}
