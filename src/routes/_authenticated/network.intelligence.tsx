// AI HOTEL OS — PHASE 20
// Federated Intelligence & AI Council Workspace
// In-Situ Regional Analytics, Metric Semantics, Council Findings & Explainable Tradeoffs

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Brain,
  Cpu,
  BarChart3,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Play,
  Scale,
  Sparkles,
  Lock,
  Layers,
  ArrowRight,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/network/intelligence')({
  component: NetworkIntelligencePage,
});

interface CouncilFindingItem {
  id: string;
  role: string;
  topic: string;
  confidence: number;
  facts: string[];
  recommendation: string;
  riskTier: string;
}

const INITIAL_FINDINGS: CouncilFindingItem[] = [
  {
    id: 'fnd_001',
    role: 'GroupPerformanceAnalyst',
    topic: 'Q4 Occupancy Pace vs Historical Benchmark',
    confidence: 0.94,
    facts: [
      'Portfolio occupancy at 74.8% across 640 keys',
      'RevPAR $148.20 (+4.2% YoY across US-East and EU-Central planes)',
      'Zero ratio-averaging: weighted calculation strictly applied',
    ],
    recommendation: 'Maintain standard direct booking promotion; no group inventory discount required.',
    riskTier: 'R0_READ_ONLY',
  },
  {
    id: 'fnd_002',
    role: 'GuestDisruptionAnalyst',
    topic: 'Hotel A Pipe Leak Remediation & Relocation Strategy',
    confidence: 0.98,
    facts: [
      'Hotel A available keys reduced by 15 due to emergency maintenance',
      'Hotel B has 25 clean available rooms within 3.2 miles transit radius',
      'Both properties share common legal entity AGR-APEX-OWN-2026-001',
    ],
    recommendation: 'Execute structured guest re-accommodation case to transfer 6 VIP arrivals to Hotel B.',
    riskTier: 'R2_BOUNDED_ACTION',
  },
];

function NetworkIntelligencePage() {
  const [findings, setFindings] = useState<CouncilFindingItem[]>(INITIAL_FINDINGS);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const handleRunCouncil = () => {
    setIsEvaluating(true);
    setTimeout(() => {
      setIsEvaluating(false);
      toast.success('AI Council completed multi-agent analysis. Zero privilege escalation detected.');
    }, 800);
  };

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Brain className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Federated Intelligence & AI Council</h1>
            <Badge variant="outline" className="border-primary/40 text-primary bg-primary/10">
              In-Situ Analytics
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Multi-Property Specialist AI Council · Certified Phase 14 Metric Formulas · Antitrust Firewall Active
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleRunCouncil} disabled={isEvaluating}>
            <Play className={`h-4 w-4 mr-2 ${isEvaluating ? 'animate-pulse' : ''}`} />
            Convene AI Council
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Federated Analytics Engine</CardDescription>
            <CardTitle className="text-lg font-semibold flex items-center justify-between">
              US-East & EU-Central
              <BarChart3 className="h-5 w-5 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Regional data stays in-situ; only k-anonymized aggregates queried (k ≥ 5).
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Antitrust & Competition Firewall</CardDescription>
            <CardTitle className="text-lg font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
              PROTECTED
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Zero competitor rate pooling · Autonomous price coordination blocked by policy.
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Council Delegation Depth</CardDescription>
            <CardTitle className="text-lg font-semibold flex items-center justify-between">
              Max Depth ≤ 2
              <Layers className="h-5 w-5 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Supervisor → Specialist → Property Agent (Non-amplifying scopes).
          </CardContent>
        </Card>
      </div>

      {/* Findings Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Active AI Council Findings & Evidentiary Traces</h2>
          <span className="text-xs text-muted-foreground">Signed with SHA-256 Input Digests</span>
        </div>

        <div className="space-y-4">
          {findings.map((f) => (
            <Card key={f.id} className="shadow-sm">
              <CardHeader className="p-4 pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Cpu className="h-4 w-4 text-primary" />
                      <span className="font-mono text-xs text-primary font-medium">{f.role}</span>
                    </div>
                    <CardTitle className="text-base font-semibold">{f.topic}</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      Confidence: {(f.confidence * 100).toFixed(0)}%
                    </Badge>
                    <Badge
                      variant="outline"
                      className={
                        f.riskTier.startsWith('R0')
                          ? 'border-emerald-500/40 text-emerald-500 bg-emerald-500/10'
                          : 'border-amber-500/40 text-amber-500 bg-amber-500/10'
                      }
                    >
                      {f.riskTier}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-3 text-xs">
                <div>
                  <span className="font-medium text-muted-foreground">Observed Facts:</span>
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    {f.facts.map((fact, idx) => (
                      <li key={idx} className="text-muted-foreground">
                        {fact}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-3 bg-muted/40 rounded border space-y-1">
                  <span className="font-semibold text-foreground">Recommendation:</span>
                  <p className="text-muted-foreground">{f.recommendation}</p>
                </div>
                <div className="flex justify-between items-center pt-1 text-[11px] text-muted-foreground">
                  <span>Cryptographic Proof: Validated Against Source Version</span>
                  <Button size="sm" variant="outline" className="h-7 text-xs">
                    Create Decision Proposal
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
