// AI HOTEL OS — PHASE 21
// Investment Committee Governance, Memo Cryptographic Binding & AI Advisory Council
// Multi-Role Signatures, Financial Model Drift Detection & Governed AI Advisers

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  FileCheck2,
  ShieldAlert,
  Sparkles,
  Users,
  CheckCircle2,
  Lock,
  AlertTriangle,
  Fingerprint,
  Scale,
  Brain,
  Vote,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/strategy/governance')({
  component: StrategyGovernancePage,
});

function StrategyGovernancePage() {
  const [selectedTab, setSelectedTab] = useState('committee');

  const committeeVotes = [
    {
      role: 'Chief Investment Officer',
      name: 'Eleanor Vance',
      vote: 'APPROVE',
      timestamp: '2026-11-19T08:30:00Z',
      sigHash: '7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d',
    },
    {
      role: 'Chief Financial Officer',
      name: 'Marcus Sterling',
      vote: 'APPROVE',
      timestamp: '2026-11-19T08:31:00Z',
      sigHash: 'a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0',
    },
    {
      role: 'General Counsel',
      name: 'Sarah Jenkins, Esq.',
      vote: 'APPROVE',
      timestamp: '2026-11-19T08:32:00Z',
      sigHash: '9f83c12a7e9b0c8d1f2e3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d',
    },
  ];

  const councilAgents = [
    {
      name: 'CapitalIQ-Analyst-Agent',
      role: 'Underwriting Analyst',
      sentiment: 'BULLISH',
      summary: '18.2% Leveraged IRR with entry at $240k/key. Exit cap spread of 25 bps is within prudent underwriting corridor.',
      recommendation: 'Secure 3-year interest rate cap corridor to eliminate floating debt risk.',
    },
    {
      name: 'LexVeritas-Auditor-Agent',
      role: 'Due Diligence Auditor',
      sentiment: 'BULLISH',
      summary: 'All 7 due diligence workstreams certified clean. Environmental Phase I and ALTA survey satisfied with zero title exceptions.',
      recommendation: 'Mandate seller indemnity escrow for pre-closing liabilities.',
    },
    {
      name: 'RevPAR-Insight-Agent',
      role: 'Market Feasibility Strategist',
      sentiment: 'BULLISH',
      summary: 'Miami Beach submarket demonstrates 4.2% annualized RevPAR growth. Direct channel manager strategy unlocks high-margin leisure capture.',
      recommendation: 'Leverage Phase 2 first-party OTA channel manager for dynamic rate fencing.',
    },
    {
      name: 'Contrarian-Challenger-Agent',
      role: 'Red Team / Devil’s Advocate',
      sentiment: 'CAUTIONARY',
      summary: 'Downturn stress test indicates vulnerability to simultaneous -10% RevPAR and +100 bps exit cap expansion (IRR drops to 8.2%).',
      recommendation: 'Hold 6-month debt service liquidity reserve ($1.0M) and enforce GMP renovation contract.',
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-purple-400 border-purple-500/40 bg-purple-500/10">
              Governance & Fiduciary Control
            </Badge>
            <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 bg-emerald-500/10">
              Quorum Unanimously Approved
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Investment Committee & AI Governance Council</h1>
          <p className="text-sm text-slate-400">
            SHA-256 Underwriting Binding, Multi-Role Quorum Signatures & Governed Advisory Agents
          </p>
        </div>
      </div>

      {/* Model Integrity Status Banner */}
      <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <Fingerprint className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <span className="font-semibold text-emerald-300 block">
              Financial Model Cryptographic Integrity: VERIFIED
            </span>
            <span className="text-slate-400">
              Active Parameters Match Approved Snapshot SHA-256: <code>e8b4...12f9</code> (Zero Model State Drift)
            </span>
          </div>
        </div>
        <Badge className="bg-emerald-600 text-white">No Drift Detected</Badge>
      </div>

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid grid-cols-2 w-full max-w-sm">
          <TabsTrigger value="committee">Investment Committee Memo</TabsTrigger>
          <TabsTrigger value="aicouncil">AI Council Advisory</TabsTrigger>
        </TabsList>

        {/* Committee Memo Tab */}
        <TabsContent value="committee" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Scale className="w-4 h-4 text-purple-500" />
                    Formal Decision Memo: Project Horizon Acquisition
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Binding authorization required before transaction execution & escrow release
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white">Status: APPROVED (3/3 Votes)</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                <div>
                  <span className="text-slate-500 block">Memo Identifier</span>
                  <span className="font-mono font-medium">memo_horizon_001</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Required Capital</span>
                  <span className="font-bold text-slate-900 dark:text-white">$11,720,000 Equity</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Underwritten Return</span>
                  <span className="font-bold text-emerald-600">18.2% IRR / 2.28x EM</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Due Diligence</span>
                  <span className="font-bold text-emerald-600">7/7 Cleared</span>
                </div>
              </div>

              {/* Multi-role votes table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <th className="p-3">Committee Role</th>
                      <th className="p-3">Voter Name</th>
                      <th className="p-3">Vote Decision</th>
                      <th className="p-3">Cryptographic Signature Hash</th>
                      <th className="p-3 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {committeeVotes.map((v, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                        <td className="p-3 font-semibold text-slate-900 dark:text-white">{v.role}</td>
                        <td className="p-3">{v.name}</td>
                        <td className="p-3">
                          <Badge className="bg-emerald-600 text-white">{v.vote}</Badge>
                        </td>
                        <td className="p-3 font-mono text-[10px] text-slate-400">
                          {v.sigHash.slice(0, 16)}...
                        </td>
                        <td className="p-3 text-right text-slate-500 font-mono text-[11px]">
                          {new Date(v.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Council Advisory Tab */}
        <TabsContent value="aicouncil" className="space-y-4 mt-4">
          <div className="p-3 bg-amber-950/20 border border-amber-500/30 rounded-lg text-amber-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Phase 19 Agent Runtime Sandbox:</strong> All AI agent outputs are labeled
              <code>ADVISORY_RECOMMENDATION_ONLY</code>. Agents cannot cast committee votes or authorize capital.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {councilAgents.map((agent, i) => (
              <Card key={i} className="border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <Brain className="w-4 h-4 text-purple-500" />
                      <div>
                        <CardTitle className="text-sm">{agent.name}</CardTitle>
                        <CardDescription className="text-xs">{agent.role}</CardDescription>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        agent.sentiment === 'BULLISH'
                          ? 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10'
                          : 'text-amber-500 border-amber-500/40 bg-amber-500/10'
                      }
                    >
                      {agent.sentiment}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{agent.summary}</p>
                  <div className="p-2 bg-slate-50 dark:bg-slate-800/40 rounded border border-slate-100 dark:border-slate-800">
                    <span className="font-semibold text-slate-900 dark:text-white block mb-0.5">
                      Key Advisory Recommendation:
                    </span>
                    <span className="text-slate-500">{agent.recommendation}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
