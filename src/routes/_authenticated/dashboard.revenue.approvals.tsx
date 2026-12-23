import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { listPricingProposals, decidePricingProposal } from "@/lib/revenue-command.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ArrowLeft, ShieldCheck, CheckCircle2, AlertTriangle, Send } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/revenue/approvals")({
  head: () => ({
    meta: [
      { title: "Pricing Approval Control Center — AI Hotel OS" },
      { name: "description", content: "Operational governance, dual-approval thresholds, and self-approval protection for rate changes." },
    ],
  }),
  component: PricingApprovalsPage,
});

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function PricingApprovalsPage() {
  const qc = useQueryClient();
  const listProps = useServerFn(listPricingProposals);
  const decideProp = useServerFn(decidePricingProposal);

  const [selectedProposal, setSelectedProposal] = useState<any | null>(null);
  const [justification, setJustification] = useState("");

  const { data: proposals } = useQuery({
    queryKey: ["revenue-command-approvals-page"],
    queryFn: () => listProps({ data: { status: "SUBMITTED" } }),
  });

  const decideMut = useMutation({
    mutationFn: (d: any) => decideProp({ data: d }),
    onSuccess: (res: any) => {
      toast.success(`Proposal ${res.status.toLowerCase()}`);
      setSelectedProposal(null);
      setJustification("");
      qc.invalidateQueries({ queryKey: ["revenue-command-approvals-page"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/dashboard/revenue">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to Revenue Command Center
          </Button>
        </Link>
      </div>

      <PageHeader
        title="Pricing Approval Control Center"
        description="Review submitted rate proposals, verify demand evidence, and enforce multi-tier governance before execution."
      />

      {proposals?.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 text-base font-semibold">Approval Queue is Clear</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            No pricing proposals are currently awaiting operational review.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {proposals?.map((p: any) => (
            <div key={p.id} className="rounded-xl border bg-card p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-sm">{p.title}</h4>
                  <div className="text-xs text-muted-foreground mt-0.5">Created: {p.createdAt.slice(0, 10)}</div>
                </div>
                <Badge variant="secondary" className="bg-amber-500/15 text-amber-600">
                  {p.status}
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-lg">
                {p.rationale}
              </p>

              <div className="flex items-center justify-between text-xs pt-1 border-t">
                <div>
                  <span className="text-muted-foreground">Est. Impact: </span>
                  <span className="font-semibold text-emerald-600">+{inr(p.estimatedFinancialImpact)}</span>
                </div>
                <Button
                  size="sm"
                  className="bg-amber-600 hover:bg-amber-700 text-white h-7 text-xs"
                  onClick={() => setSelectedProposal(p)}
                >
                  Review & Decide
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedProposal && (
        <Dialog open={Boolean(selectedProposal)} onOpenChange={() => setSelectedProposal(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Decide Proposal #{selectedProposal.id.slice(0, 8)}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <div>
                <span className="font-semibold">Title: </span>
                <span>{selectedProposal.title}</span>
              </div>
              <div>
                <Label className="text-xs">Decision Justification (Audited)</Label>
                <Input
                  placeholder="Reason for approval or rejection..."
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() =>
                  decideMut.mutate({
                    id: selectedProposal.id,
                    action: "REJECT",
                    justification: justification || "Rejected in queue.",
                  })
                }
              >
                Reject
              </Button>
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() =>
                  decideMut.mutate({
                    id: selectedProposal.id,
                    action: "APPROVE",
                    justification: justification || "Approved by Revenue Manager.",
                  })
                }
              >
                Approve
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
