import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { AiManagerChat } from "@/components/ai-manager-chat";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/ai-manager")({
  component: AiManagerPage,
});

function AiManagerPage() {
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <PageHeader
        title="AI Manager"
        description="Your digital hotel manager — insights, predictions, and recommendations on demand."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/ai/studio">
              <Button variant="outline" size="sm">Workflow Nodes</Button>
            </Link>
            <Link to="/dashboard/ai-agents">
              <Button variant="outline" size="sm">Agent Approvals</Button>
            </Link>
            <Link to="/platform/ai/control">
              <Button variant="outline" size="sm">Control Tower</Button>
            </Link>
          </div>
        }
      />
      <div className="flex-1 overflow-hidden rounded-xl border bg-card">
        <AiManagerChat autoFocus />
      </div>
    </div>
  );
}
