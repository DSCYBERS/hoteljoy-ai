// AI HOTEL OS — PHASE 19
// Agent Creator Studio & Visual Workflow Builder
// Wired to real server workflowCompiler (DAG cycle, reachability, tool & approval checks) and durableWorkflowRuntime

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  compileWorkflowGraphFn,
  getAgentStudioOverviewFn,
  triggerAgentRunFn,
} from "@/lib/agent-studio.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bot,
  Cpu,
  GitBranch,
  Lock,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Workflow,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/ai/studio")({
  component: AgentCreatorStudioPage,
});

const NODE_TYPES = [
  "TRIGGER_EVENT",
  "TRIGGER_SCHEDULE",
  "TRIGGER_MANUAL",
  "READ_CANONICAL_DATA",
  "TRANSFORM_DETERMINISTIC",
  "AI_ANALYZE",
  "CONDITION",
  "WAIT_FOR_APPROVAL",
  "CREATE_ACTION_PROPOSAL",
  "EXECUTE_APPROVED_DOMAIN_ACTION",
  "NOTIFY_AUTHORIZED_RECIPIENT",
  "ESCALATE_TO_HUMAN",
  "END",
] as const;

const RISK_TIERS = [
  "R0_READ_ONLY",
  "R1_PROPOSAL_ONLY",
  "R2_BOUNDED_ACTION",
  "R3_HIGH_IMPACT_APPROVAL",
] as const;

interface StudioNode {
  id: string;
  type: (typeof NODE_TYPES)[number];
  title: string;
  config: Record<string, unknown>;
  toolId?: string;
  riskTier: (typeof RISK_TIERS)[number];
}

interface StudioEdge {
  id: string;
  source: string;
  target: string;
  conditionLabel?: string;
}

const DEFAULT_NODES: StudioNode[] = [
  { id: "node_1", type: "TRIGGER_SCHEDULE", title: "Daily at 08:00 Local", config: {}, riskTier: "R0_READ_ONLY" },
  {
    id: "node_2",
    type: "READ_CANONICAL_DATA",
    title: "Read Housekeeping Backlog",
    config: {},
    toolId: "housekeeping.tasks.summary.read",
    riskTier: "R0_READ_ONLY",
  },
  {
    id: "node_3",
    type: "READ_CANONICAL_DATA",
    title: "Read Staff Coverage",
    config: {},
    toolId: "workforce.coverage.summary.read",
    riskTier: "R0_READ_ONLY",
  },
  { id: "node_4", type: "AI_ANALYZE", title: "Synthesize Turnaround Delays & Gaps", config: {}, riskTier: "R0_READ_ONLY" },
  {
    id: "node_5",
    type: "CREATE_ACTION_PROPOSAL",
    title: "Propose Priority Task Reordering",
    config: {},
    toolId: "housekeeping.task_priority.propose",
    riskTier: "R1_PROPOSAL_ONLY",
  },
  { id: "node_6", type: "WAIT_FOR_APPROVAL", title: "Human Manager Sign-off Checkpoint", config: {}, riskTier: "R2_BOUNDED_ACTION" },
  {
    id: "node_7",
    type: "EXECUTE_APPROVED_DOMAIN_ACTION",
    title: "Update Housekeeping Queue",
    config: {},
    toolId: "housekeeping.task.update_priority",
    riskTier: "R2_BOUNDED_ACTION",
  },
  { id: "node_8", type: "END", title: "Workflow Complete & Log Audit", config: {}, riskTier: "R0_READ_ONLY" },
];

const DEFAULT_EDGES: StudioEdge[] = [
  { id: "edge_1_2", source: "node_1", target: "node_2" },
  { id: "edge_2_3", source: "node_2", target: "node_3" },
  { id: "edge_3_4", source: "node_3", target: "node_4" },
  { id: "edge_4_5", source: "node_4", target: "node_5" },
  { id: "edge_5_6", source: "node_5", target: "node_6" },
  { id: "edge_6_7", source: "node_6", target: "node_7", conditionLabel: "APPROVED" },
  { id: "edge_7_8", source: "node_7", target: "node_8" },
];

function AgentCreatorStudioPage() {
  const qc = useQueryClient();
  const loadOverview = useServerFn(getAgentStudioOverviewFn);
  const compileGraph = useServerFn(compileWorkflowGraphFn);
  const triggerRun = useServerFn(triggerAgentRunFn);

  const { data: overview } = useQuery({
    queryKey: ["agent-studio-overview"],
    queryFn: () => loadOverview(),
  });

  const tools = (overview?.tools ?? []) as any[];
  const runs = (overview?.runs ?? []) as any[];
  const [activeTab, setActiveTab] = useState("builder");
  const [agentName, setAgentName] = useState("Housekeeping Operations Assistant");
  const [department, setDepartment] = useState("HOUSEKEEPING");
  const [nodes, setNodes] = useState<StudioNode[]>(DEFAULT_NODES);
  const [edges, setEdges] = useState<StudioEdge[]>(DEFAULT_EDGES);
  const [compiledPlan, setCompiledPlan] = useState<any | null>(null);

  const [addNodeOpen, setAddNodeOpen] = useState(false);
  const [newNode, setNewNode] = useState({
    type: "AI_ANALYZE" as (typeof NODE_TYPES)[number],
    title: "",
    toolId: "",
    riskTier: "R0_READ_ONLY" as (typeof RISK_TIERS)[number],
    connectFromId: "node_1",
    connectToId: "",
  });

  const [edgeOpen, setEdgeOpen] = useState(false);
  const [newEdge, setNewEdge] = useState({ source: "node_1", target: "node_2", conditionLabel: "" });

  const compileMut = useMutation({
    mutationFn: () =>
      compileGraph({
        data: {
          graph: {
            workflowId: `wf_${department.toLowerCase()}`,
            version: "1.0.0",
            nodes,
            edges,
          },
        },
      }),
    onSuccess: (plan: any) => {
      setCompiledPlan(plan);
      toast.success(`Compiled plan ${plan.workflowPlanId} (${plan.sourceGraphHash.slice(0, 12)}…)`);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const runMut = useMutation({
    mutationFn: () =>
      triggerRun({
        data: {
          runId: `run_${Date.now()}`,
          agentId: "housekeeping-ops-assistant",
          version: "1.0.0",
          tenantId: overview?.currentUserId ?? "system",
          propertyId: "default",
          triggerType: "MANUAL",
        },
      }),
    onSuccess: (run: any) => {
      toast.success(`Started durable workflow run ${run.runId}`);
      qc.invalidateQueries({ queryKey: ["agent-studio-overview"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  function handleAddNode() {
    const nextId = `node_${Date.now().toString().slice(-4)}`;
    const created: StudioNode = {
      id: nextId,
      type: newNode.type,
      title: newNode.title.trim(),
      config: {},
      ...(newNode.toolId && newNode.toolId !== "none" ? { toolId: newNode.toolId } : {}),
      riskTier: newNode.riskTier,
    };
    setNodes((prev) => [...prev, created]);
    const addedEdges: StudioEdge[] = [];
    if (newNode.connectFromId && newNode.connectFromId !== "none") {
      addedEdges.push({ id: `edge_${newNode.connectFromId}_${nextId}`, source: newNode.connectFromId, target: nextId });
    }
    if (newNode.connectToId && newNode.connectToId !== "none") {
      addedEdges.push({ id: `edge_${nextId}_${newNode.connectToId}`, source: nextId, target: newNode.connectToId });
    }
    if (addedEdges.length > 0) setEdges((prev) => [...prev, ...addedEdges]);
    setCompiledPlan(null);
    setAddNodeOpen(false);
    setNewNode({ ...newNode, title: "", toolId: "", connectToId: "" });
    toast.success(`Added node "${created.title}". Re-compile to verify graph integrity.`);
  }

  function removeNode(nodeId: string) {
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) => prev.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setCompiledPlan(null);
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">AI Agent & Workflow Node Studio</h1>
            <Badge variant="outline" className="border-primary text-primary">
              DAG Compiler Connected
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Configure node connections, verify cycle/approval invariants server-side, and dispatch durable runs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/dashboard/ai-agents">
            <Button variant="outline" size="sm">
              <ShieldCheck className="w-4 h-4 mr-1.5" /> Approval Inbox
            </Button>
          </Link>
          <Button size="sm" variant="outline" onClick={() => runMut.mutate()} disabled={runMut.isPending}>
            <Play className="w-4 h-4 mr-1.5" />
            {runMut.isPending ? "Starting…" : "Run Workflow"}
          </Button>
          <Button size="sm" onClick={() => compileMut.mutate()} disabled={compileMut.isPending}>
            <Cpu className="w-4 h-4 mr-1.5" />
            {compileMut.isPending ? "Compiling…" : "Compile Workflow Plan"}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-3 w-full md:w-auto">
          <TabsTrigger value="builder">Nodes & Edge Routing ({nodes.length} / {edges.length})</TabsTrigger>
          <TabsTrigger value="metadata">Agent Config & Runs ({runs.length})</TabsTrigger>
          <TabsTrigger value="tools">Registered Tools ({tools.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="builder" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Workflow className="w-5 h-5 text-primary" />
                  Workflow Execution Graph: {agentName}
                </CardTitle>
                <CardDescription>
                  Server compiler verifies acyclic edges, terminal nodes, tool contracts, and human approval checkpoints.
                </CardDescription>
              </div>
              {compiledPlan && (
                <Badge variant="outline" className="text-emerald-600 border-emerald-400 font-mono text-xs">
                  Compiled SHA-256: {String(compiledPlan.sourceGraphHash).slice(0, 12)}…
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
                {/* Nodes */}
                <div className="space-y-2.5 p-4 bg-muted/30 border rounded-lg">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                    Workflow Nodes ({nodes.length})
                  </div>
                  {nodes.map((node, index) => (
                    <div key={node.id} className="p-3 bg-background border rounded-lg shadow-sm flex items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary" className="font-mono text-[10px]">{node.id}</Badge>
                          <span className="font-semibold text-sm">{node.title}</span>
                          <Badge variant="outline" className="text-[10px] font-mono">{node.type}</Badge>
                          <Badge variant={node.riskTier === "R0_READ_ONLY" ? "outline" : "default"} className="text-[10px]">
                            {node.riskTier}
                          </Badge>
                        </div>
                        {node.toolId && (
                          <div className="text-xs text-muted-foreground font-mono">
                            Bound Tool: <span className="text-foreground">{node.toolId}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-muted-foreground font-mono">#{index + 1}</span>
                        {nodes.length > 2 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Remove ${node.id}`}
                            className="h-7 w-7 p-0 text-destructive"
                            onClick={() => removeNode(node.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Directed Edges */}
                <div className="space-y-2 p-4 bg-muted/20 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Node Connections ({edges.length})
                    </span>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setEdgeOpen(true)}>
                      <GitBranch className="w-3 h-3 mr-1" /> Connect Edge
                    </Button>
                  </div>
                  {edges.map((edge) => (
                    <div key={edge.id} className="flex items-center justify-between rounded border bg-background px-2.5 py-2 text-xs font-mono">
                      <span className="truncate">
                        {edge.source} → {edge.target}
                        {edge.conditionLabel ? ` [${edge.conditionLabel}]` : ""}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove edge ${edge.id}`}
                        className="text-muted-foreground hover:text-destructive ml-2"
                        onClick={() => {
                          setEdges((prev) => prev.filter((e) => e.id !== edge.id));
                          setCompiledPlan(null);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setAddNodeOpen(true)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Graph Node
                </Button>
                <div className="text-xs text-muted-foreground">
                  {compiledPlan
                    ? `Verified execution order (${compiledPlan.executionOrder?.length ?? 0} nodes) · Max tier: ${compiledPlan.maxRiskTier} · Approval gate: ${compiledPlan.hasApprovalGates ? "Enforced" : "None"}`
                    : "Click Compile Workflow Plan to run server DAG & safety validation."}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metadata" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Agent Config & Recent Durable Runs</CardTitle>
              <CardDescription>Configure department routing and inspect server-recorded workflow runs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Agent Display Name</Label>
                  <Input value={agentName} onChange={(e) => setAgentName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Target Department</Label>
                  <Select value={department} onValueChange={setDepartment}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["HOUSEKEEPING", "FRONT_DESK", "MAINTENANCE", "REVENUE", "GENERAL_OPS"].map((d) => (
                        <SelectItem key={d} value={d}>{d}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Recent Workflow Runs ({runs.length})
                </div>
                {runs.length === 0 ? (
                  <p className="text-xs text-muted-foreground border rounded-lg p-4">
                    No runs started in this runtime yet. Click Run Workflow above to trigger a checkpointed run.
                  </p>
                ) : (
                  <div className="divide-y border rounded-lg text-xs">
                    {runs.map((r: any) => (
                      <div key={r.runId} className="p-3 flex items-center justify-between">
                        <div>
                          <span className="font-mono font-semibold">{r.runId}</span>
                          <span className="ml-2 text-muted-foreground">{r.agentId} ({r.triggerType})</span>
                        </div>
                        <Badge variant="outline">{r.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tools" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" />
                Live Server Tool Registry ({tools.length})
              </CardTitle>
              <CardDescription>
                Authoritative contracts loaded from HotelToolRegistryService. R4 prohibited operations are blocked at compile time.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y border rounded-lg">
                {tools.map((tool: any) => (
                  <div key={tool.toolId} className="p-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-xs">
                    <div>
                      <span className="font-mono font-semibold">{tool.toolId}</span>
                      <p className="text-muted-foreground mt-0.5">{tool.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline">{tool.domainOwner}</Badge>
                      <Badge variant={tool.riskTier === "R0_READ_ONLY" ? "outline" : "secondary"}>{tool.riskTier}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Graph Node Dialog */}
      <Dialog open={addNodeOpen} onOpenChange={setAddNodeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add & Connect Workflow Node</DialogTitle>
            <DialogDescription>Insert a new node into the workflow graph and connect its source edge.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Node Title</Label>
              <Input
                value={newNode.title}
                onChange={(e) => setNewNode({ ...newNode, title: e.target.value })}
                placeholder="e.g. Check VIP Arrivals"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Node Type</Label>
                <Select value={newNode.type} onValueChange={(v) => setNewNode({ ...newNode, type: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NODE_TYPES.map((t) => <SelectItem key={t} value={t} className="text-xs font-mono">{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Risk Tier</Label>
                <Select value={newNode.riskTier} onValueChange={(v) => setNewNode({ ...newNode, riskTier: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RISK_TIERS.map((r) => <SelectItem key={r} value={r} className="text-xs font-mono">{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Bind Registered Tool (optional)</Label>
              <Select value={newNode.toolId || "none"} onValueChange={(v) => setNewNode({ ...newNode, toolId: v })}>
                <SelectTrigger><SelectValue placeholder="No tool binding" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {tools.map((t: any) => (
                    <SelectItem key={t.toolId} value={t.toolId} className="text-xs font-mono">
                      {t.toolId}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Connect From</Label>
                <Select value={newNode.connectFromId} onValueChange={(v) => setNewNode({ ...newNode, connectFromId: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {nodes.map((n) => <SelectItem key={n.id} value={n.id}>{n.id} ({n.title})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Connect To (optional)</Label>
                <Select value={newNode.connectToId || "none"} onValueChange={(v) => setNewNode({ ...newNode, connectToId: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {nodes.map((n) => <SelectItem key={n.id} value={n.id}>{n.id} ({n.title})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddNodeOpen(false)}>Cancel</Button>
            <Button disabled={!newNode.title.trim()} onClick={handleAddNode}>Add Node</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Connect Edge Dialog */}
      <Dialog open={edgeOpen} onOpenChange={setEdgeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect Directed Edge</DialogTitle>
            <DialogDescription>Link a source node to a target node. Cycles are rejected by the compiler.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Source Node</Label>
              <Select value={newEdge.source} onValueChange={(v) => setNewEdge({ ...newEdge, source: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{nodes.map((n) => <SelectItem key={n.id} value={n.id}>{n.id} — {n.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Target Node</Label>
              <Select value={newEdge.target} onValueChange={(v) => setNewEdge({ ...newEdge, target: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{nodes.map((n) => <SelectItem key={n.id} value={n.id}>{n.id} — {n.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Condition Label (optional)</Label>
              <Input
                value={newEdge.conditionLabel}
                onChange={(e) => setNewEdge({ ...newEdge, conditionLabel: e.target.value })}
                placeholder="e.g. APPROVED"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdgeOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                setEdges((prev) => [
                  ...prev,
                  {
                    id: `edge_${newEdge.source}_${newEdge.target}_${Date.now().toString().slice(-3)}`,
                    source: newEdge.source,
                    target: newEdge.target,
                    ...(newEdge.conditionLabel.trim() ? { conditionLabel: newEdge.conditionLabel.trim() } : {}),
                  },
                ]);
                setCompiledPlan(null);
                setEdgeOpen(false);
                toast.success(`Connected ${newEdge.source} → ${newEdge.target}`);
              }}
            >
              Connect Edge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
