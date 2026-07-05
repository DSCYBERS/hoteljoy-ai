import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { AiManagerChat } from "@/components/ai-manager-chat";

export const Route = createFileRoute("/_authenticated/ai-manager")({
  component: AiManagerPage,
});

function AiManagerPage() {
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <PageHeader
        title="AI Manager"
        description="Your digital hotel manager — insights, predictions, and recommendations on demand."
      />
      <div className="flex-1 overflow-hidden rounded-xl border bg-card">
        <AiManagerChat autoFocus />
      </div>
    </div>
  );
}
