import { LibraryView } from "@/components/library/LibraryView";

export default function VaultPage() {
  return (
    <LibraryView
      team="leadership"
      title="Leadership Vault"
      subtitle="Restricted to leadership team members. Anything generated from these files stays restricted."
    />
  );
}
