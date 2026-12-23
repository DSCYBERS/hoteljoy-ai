// AI HOTEL OS — PHASE 16
// Global Hotel Fleet Operations, AI Customer Success & Autonomous Support Cloud
// Support Command Center: Ticket Management, SLA Clocks, AI Copilot & Zero-Trust JIT Access

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LifeBuoy,
  Clock,
  Bot,
  KeyRound,
  ShieldCheck,
  AlertTriangle,
  PlayCircle,
  RefreshCw,
  CheckCircle2,
  Lock,
  UserCheck,
  FileText,
  Search,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/platform/support')({
  component: SupportCommandCenterPage,
});

function SupportCommandCenterPage() {
  const [activeTab, setActiveTab] = useState('cases');
  const [activeJitGrant, setActiveJitGrant] = useState<{ id: string; expiresAt: string; role: string } | null>(null);
  const [copilotDiagnosis, setCopilotDiagnosis] = useState<{
    summary: string;
    subsystem: string;
    confidence: number;
    evidenceCount: number;
  } | null>(null);
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  const handleRequestJITAccess = () => {
    setActiveJitGrant({
      id: 'jit_98124',
      expiresAt: '58 mins remaining',
      role: 'SUPPORT_DIAGNOSTICS_READONLY',
    });
    toast.success('JIT Ephemeral Grant Approved', {
      description: 'Supervisor approved 60-min read-only diagnostic grant. All actions audited.',
    });
  };

  const handleRunCopilotDiagnosis = () => {
    setIsDiagnosing(true);
    setTimeout(() => {
      setIsDiagnosing(false);
      setCopilotDiagnosis({
        summary: 'Consecutive HTTP 504 timeouts from OTA upstream. Outbound circuit breaker tripped.',
        subsystem: 'OTA_DISTRIBUTION',
        confidence: 94.5,
        evidenceCount: 3,
      });
      toast.info('AI Diagnosis Completed', {
        description: 'Examined 3 read-only tools. Proposes RBK_L2_RESET_CIRCUIT_BREAKER.',
      });
    }, 700);
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight">Support Command Center & AI Copilot</h2>
            <Badge variant="outline" className="bg-purple-500/10 text-purple-500 border-purple-500/20">
              SLA Compliance: 99.4%
            </Badge>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
              Zero Standing Privileges
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Enterprise case triage, contractual SLA clocks, strictly bounded AI diagnostics & Just-In-Time access grants.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeJitGrant ? (
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/30 flex items-center gap-1.5 py-1 px-3">
              <KeyRound className="h-3.5 w-3.5" />
              Active JIT Grant ({activeJitGrant.expiresAt})
            </Badge>
          ) : (
            <Button size="sm" variant="outline" onClick={handleRequestJITAccess}>
              <KeyRound className="mr-1.5 h-4 w-4" />
              Request JIT Support Access
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Cases</CardTitle>
            <LifeBuoy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">14</div>
            <p className="text-xs text-muted-foreground mt-1">0 Critical P1 unassigned</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contractual SLA Clocks</CardTitle>
            <Clock className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">100% Met</div>
            <p className="text-xs text-emerald-500 mt-1">P1 First Response: 9m avg (Target: 15m)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Copilot Accuracy</CardTitle>
            <Bot className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">96.8%</div>
            <p className="text-xs text-muted-foreground mt-1">Bounded read-only diagnosis</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">JIT Access Audits</CardTitle>
            <ShieldCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">100% Audited</div>
            <p className="text-xs text-muted-foreground mt-1">Zero standing privileges</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="cases">Enterprise Support Cases</TabsTrigger>
          <TabsTrigger value="copilot">AI Support Copilot</TabsTrigger>
          <TabsTrigger value="jit-security">Zero-Trust JIT Access</TabsTrigger>
        </TabsList>

        <TabsContent value="cases" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Priority Support Queue & SLA Enforcement</CardTitle>
              <CardDescription>
                Tier-based SLA timers calculate contractual resolution deadlines with automated clock pause during customer waiting states.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { id: 'CASE-20261118-1002', prop: 'Grand Palace Resort', title: 'OTA Rate sync lagging behind central CRS', priority: 'P2_MAJOR', status: 'INVESTIGATING', due: '3h 12m' },
                  { id: 'CASE-20261118-1003', prop: 'Sunset Mountain Lodge', title: 'Thermal receipt printer paper jam sensor offline', priority: 'P3_STANDARD', status: 'OPEN', due: '18h 45m' },
                  { id: 'CASE-20261118-1004', prop: 'The Azure Waterfront', title: 'Billing reconciliation question for Q3 room overages', priority: 'P4_LOW', status: 'OPEN', due: '46h 10m' },
                ].map((c, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg border bg-card/50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{c.id}</span>
                        <span className="font-semibold text-sm">{c.title}</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">Property: {c.prop} | SLA Deadline: {c.due}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={c.priority === 'P2_MAJOR' ? 'bg-amber-500/10 text-amber-500' : 'bg-blue-500/10 text-blue-500'}>
                        {c.priority}
                      </Badge>
                      <Badge variant="outline">{c.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="copilot" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>AI Support Copilot (Strictly Bounded Diagnostics)</CardTitle>
              <CardDescription>
                AI Copilot executes read-only tools to correlate logs and circuit breakers. Write actions and direct database mutations are strictly banned.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/20">
                <div>
                  <div className="font-semibold text-sm">Target Case: CASE-20261118-1002 (OTA Rate sync lagging)</div>
                  <div className="text-xs text-muted-foreground">Property: Grand Palace Resort | Subsystem: Distribution</div>
                </div>
                <Button size="sm" onClick={handleRunCopilotDiagnosis} disabled={isDiagnosing}>
                  <Bot className="mr-1.5 h-4 w-4" />
                  Run AI Diagnosis
                </Button>
              </div>

              {copilotDiagnosis && (
                <div className="p-4 border rounded-lg bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Diagnosis Summary</span>
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-500">
                      Confidence: {copilotDiagnosis.confidence}%
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{copilotDiagnosis.summary}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs border-t pt-3">
                    <div><strong>Suspected Subsystem:</strong> {copilotDiagnosis.subsystem}</div>
                    <div><strong>Evidence Citing:</strong> 3 read-only tools executed</div>
                    <div><strong>Proposed Runbook:</strong> RBK_L2_RESET_CIRCUIT_BREAKER</div>
                    <div><strong>Execution Boundary:</strong> Requires SRE Supervisor Sign-off</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jit-security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Zero-Trust Just-In-Time (JIT) Support Access</CardTitle>
              <CardDescription>
                Engineers hold zero standing access. Ephemeral grants are time-bounded (max 240 mins) and require ticket justification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3 border rounded-lg bg-muted/20 text-xs space-y-1">
                <div className="font-semibold text-sm text-foreground">Prohibited Support Actions (Hard Policy Invariants):</div>
                <div className="text-muted-foreground">• Support staff cannot issue guest financial refunds.</div>
                <div className="text-muted-foreground">• Support staff cannot override or publish live room rates.</div>
                <div className="text-muted-foreground">• Support staff cannot physically unlock guest rooms or disable hotel locks.</div>
                <div className="text-muted-foreground">• All database and log inspections are cryptographically recorded in the audit trail.</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
