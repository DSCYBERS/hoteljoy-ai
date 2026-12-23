// AI HOTEL OS — PHASE 19
// Hotel Agent Management & Real-Time Human Approval Center
// Wired directly to server agentRegistry, humanApprovalEngine, housekeepingOperationsAssistant, and kill switches

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  activateKillSwitchFn,
  deactivateKillSwitchFn,
  executeHousekeepingBriefingFn,
  getAgentStudioOverviewFn,
  recordActionApprovalFn,
  rejectActionProposalFn,
} from "@/lib/agent-studio.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Bot,
  CheckCircle2,
  Clock,
  FileCheck,
  Lock,
  PauseCircle,
  Play,
  PlayCircle,
  ShieldAlert,
  Workflow,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/ai-agents")({
  component: HotelAiAgentsManagementPage,
});

function HotelAiAgentsManagementPage() {
  const qc = useQueryClient();
  const loadOverview = useServerFn(getAgentStudioOverviewFn);
  const runBriefing = useServerFn(executeHousekeepingBriefingFn);
  const approveProposal = useServerFn(recordActionApprovalFn);
  const rejectProposal = useServerFn(rejectActionProposalFn);
  const activateKill = useServerFn(activateKillSwitchFn);
  const deactivateKill = useServerFn(deactivateKillSwitchFn);

  const { data: overview, isLoading } = useQuery({
    queryKey: ["agent-studio-overview"],
    queryFn: () => loadOverview(),
    refetchInterval: 10000,
  });

  const [activeTab, setActiveTab] = useState("approvals");
  const agents = (overview?.agents ?? []) as any[];
  const proposals = (overview?.pendingProposals ?? []) as any[];
  const killSwitches = (overview?.activeKillSwitches ?? []) as any[];
  const runs = (overview?.runs ?? []) as any[];
  const userId = overview?.currentUserId ?? "system";

  const isAgentPaused = (agentId: string) =>
    killSwitches.some((k: any) => k.isActive && k.scope === "AGENT_TYPE" && k.targetId === agentId);

  const briefingMut = useMutation({
    mutationFn: () =>
      runBriefing({
        data: {
          tenantId: userId,
          propertyId: "default",
          initiatingUserId: userId,
          callerRole: "HOTEL_GENERAL_MANAGER",
          shouldProposePriorityChange: true,
        },
      }),
    onSuccess: (res: any) => {
      toast.success(
        res?.proposalId
          ? `Briefing complete; proposal ${res.proposalId} queued for approval.`
          : "Housekeeping briefing run completed.",
      );
      qc.invalidateQueries({ queryKey: ["agent-studio-overview"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const approveMut = useMutation({
    mutationFn: (prop: any) =>
      approveProposal({
        data: {
          proposalId: prop.proposalId,
          approverUserId: userId,
          approverRole: "general_manager",
          approverTenantId: userId,
          submittedPayloadDigest: prop.payloadDigest ?? prop.proposedActionDigest,
        },
      }),
    onSuccess: (res: any) => {
      toast.success(`Proposal ${res.proposalId} verified & approved.`);
      qc.invalidateQueries({ queryKey: ["agent-studio-overview"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const rejectMut = useMutation({
    mutationFn: (proposalId: string) =>
      rejectProposal({
        data: {
          proposalId,
          rejectorUserId: userId,
          reason: "Rejected by hotel operator in Approval Inbox",
        },
      }),
    onSuccess: (res: any) => {
      toast.info(`Proposal ${res.proposalId} rejected.`);
      qc.invalidateQueries({ queryKey: ["agent-studio-overview"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggleKillMut = useMutation({
    mutationFn: async ({ agentId, paused }: { agentId: string; paused: boolean }) => {
      if (paused) {
        await deactivateKill({ data: { scope: "AGENT_TYPE", targetId: agentId } });
      } else {
        await activateKill({
          data: {
            id: `ks_${Date.now()}`,
            scope: "AGENT_TYPE",
            targetId: agentId,
            reason: "Paused via Agent Management Console",
            activatedByUserId: userId,
          },
        });
      }
    },
    onSuccess: () => {
      toast.success("Agent runtime state updated");
      qc.invalidateQueries({ queryKey: ["agent-studio-overview"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Hotel AI Agents & Approvals</h1>
            <Badge variant="outline" className="border-primary text-primary">
              Live Control Center
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Review pending agent action proposals, dispatch housekeeping briefings, and manage runtime kill switches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/ai/studio">
            <Button variant="outline" size="sm">
              <Workflow className="w-4 h-4 mr-1.5" /> Workflow Node Studio
            </Button>
          </Link>
          <Link to="/platform/ai/control">
            <Button variant="outline" size="sm">
              <ShieldAlert className="w-4 h-4 mr-1.5" /> AI Control Tower
            </Button>
          </Link>
          <Button size="sm" disabled={briefingMut.isPending} onClick={() => briefingMut.mutate()}>
            <Play className="w-4 h-4 mr-1.5" />
            {briefingMut.isPending ? "Running Briefing…" : "Run Housekeeping Briefing"}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-3 w-full md:w-auto">
          <TabsTrigger value="approvals">Pending Approvals ({proposals.length})</TabsTrigger>
          <TabsTrigger value="active-agents">Registered Agents ({agents.length})</TabsTrigger>
          <TabsTrigger value="runs">Workflow Runs ({runs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="approvals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-amber-500" />
                Human Approval Inbox
              </CardTitle>
              <CardDescription>
                Actions proposed by AI agents require explicit server-verified human sign-off before execution.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading approval inbox…</p>
              ) : proposals.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground border-2 border-dashed rounded-lg space-y-2">
                  <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
                  <p className="font-semibold text-foreground">Inbox Zero</p>
                  <p className="text-xs">
                    No pending action proposals. Click <strong>Run Housekeeping Briefing</strong> above to generate a live reviewable proposal.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {proposals.map((prop: any) => (
                    <div key={prop.proposalId} className="p-4 border rounded-lg bg-card shadow-sm space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b pb-2">
                        <div>
                          <span className="font-bold text-base">{prop.actionType ?? prop.toolId}</span>
                          <span className="text-xs text-muted-foreground ml-2">by {prop.agentId}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs font-mono">
                            Target: {prop.targetResourceId}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">{prop.riskTier}</Badge>
                          <Badge variant="outline" className="text-xs text-amber-600 border-amber-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {prop.status}
                          </Badge>
                        </div>
                      </div>

                      <p className="text-sm text-foreground">{prop.reason}</p>

                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2 text-xs text-muted-foreground">
                        <div className="font-mono">
                          Digest: <span className="text-foreground">{String(prop.payloadDigest ?? prop.proposedActionDigest ?? "").slice(0, 14)}…</span> · Id: <span className="text-foreground">{prop.proposalId}</span>
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={rejectMut.isPending}
                            onClick={() => rejectMut.mutate(prop.proposalId)}
                          >
                            <XCircle className="w-4 h-4 mr-1 text-red-500" />
                            Reject Proposal
                          </Button>
                          <Button
                            size="sm"
                            disabled={approveMut.isPending}
                            onClick={() => approveMut.mutate(prop)}
                          >
                            <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-500" />
                            Verify & Execute
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="active-agents" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.map((ag: any) => {
              const paused = isAgentPaused(ag.agentId);
              return (
                <Card key={ag.agentId}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div>
                      <CardTitle className="text-base">{ag.displayName}</CardTitle>
                      <CardDescription className="text-xs">
                        {ag.publisherClass} · {ag.agentId}
                      </CardDescription>
                    </div>
                    <Badge variant={paused ? "secondary" : "default"}>{paused ? "PAUSED" : "ACTIVE"}</Badge>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">{ag.description}</p>
                    <div className="text-xs space-y-1">
                      <div><strong>Department:</strong> {ag.department}</div>
                      <div><strong>Risk Tier:</strong> {ag.riskTier}</div>
                    </div>
                    <div className="pt-2 border-t flex justify-between items-center">
                      <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Tenant Isolated
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={toggleKillMut.isPending}
                        onClick={() => toggleKillMut.mutate({ agentId: ag.agentId, paused })}
                      >
                        {paused ? (
                          <><PlayCircle className="w-4 h-4 mr-1 text-emerald-500" /> Resume Agent</>
                        ) : (
                          <><PauseCircle className="w-4 h-4 mr-1 text-amber-500" /> Pause Agent</>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="runs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Checkpointed Runtime Executions</CardTitle>
              <CardDescription>Live runs tracked by DurableWorkflowRuntimeService.</CardDescription>
            </CardHeader>
            <CardContent>
              {runs.length === 0 ? (
                <p className="text-xs text-muted-foreground">No workflow runs recorded yet in this instance.</p>
              ) : (
                <div className="divide-y border rounded-lg text-sm">
                  {runs.map((r: any) => (
                    <div key={r.runId} className="p-3 flex justify-between items-center">
                      <div>
                        <span className="font-mono font-semibold">{r.runId}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{r.agentId} · {r.triggerType}</span>
                      </div>
                      <Badge variant="outline">{r.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
