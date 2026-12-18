import { AdminPanel } from "@/components/shell/AdminPanel";
import { PageHeader } from "@/components/ui/primitives";

export default function AdminPage() {
  return (
    <>
      <PageHeader title="Admin" subtitle="Workspace access overview." />
      <AdminPanel />
    </>
  );
}
