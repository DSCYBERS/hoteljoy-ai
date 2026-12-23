// AI HOTEL OS — PHASE 21
// Confidential Deal Room & Transaction Milestone Command Center
// Multi-Party Data Room, Due Diligence Workstream Verifications & Escrow Handoff

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Lock,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Download,
  AlertTriangle,
  Building,
  DollarSign,
  Briefcase,
  Users,
} from 'lucide-react';

const TRANSACTION_STAGES = [
  'TARGET_IDENTIFIED',
  'NDA_EXECUTED',
  'PRELIMINARY_UNDERWRITING',
  'LOI_ISSUED',
  'LOI_COUNTERSIGNED',
  'EXCLUSIVITY_PERIOD',
  'DUE_DILIGENCE_OPEN',
  'DEFINITIVE_PSA_DRAFTED',
  'INVESTMENT_COMMITTEE_APPROVED',
  'PSA_EXECUTED_DEPOSIT_FUNDED',
  'LENDER_COMMITMENT_SECURED',
  'TITLE_SURVEY_CLEARED',
  'CLOSING_ESCROW_SETTLED',
  'POST_CLOSE_TRANSITION_COMPLETED',
];

export const Route = createFileRoute('/_authenticated/strategy/deals')({
  component: StrategyDealsPage,
});

function StrategyDealsPage() {
  const [selectedTab, setSelectedTab] = useState('dataroom');

  const sampleDocuments = [
    {
      id: 'doc_1',
      name: 'Horizon_STR_Report_Historical_3Yr.pdf',
      category: 'Financial / STR Benchmark',
      size: '4.85 MB',
      sha256: '9f83c12a7e9b0c8d1f2e3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d',
      watermark: 'CONFIDENTIAL_APEX_CAPITAL_VANCE',
    },
    {
      id: 'doc_2',
      name: 'Phase_I_Environmental_Site_Assessment.pdf',
      category: 'Environmental / Engineering',
      size: '12.4 MB',
      sha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0',
      watermark: 'CONFIDENTIAL_APEX_CAPITAL_VANCE',
    },
    {
      id: 'doc_3',
      name: 'ALTA_ACSM_Land_Title_Survey_Boundaries.pdf',
      category: 'Title & Zoning',
      size: '8.12 MB',
      sha256: '3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d',
      watermark: 'CONFIDENTIAL_APEX_CAPITAL_VANCE',
    },
    {
      id: 'doc_4',
      name: 'Property_Condition_Assessment_MEP_Roof.pdf',
      category: 'Property Physical Inspection',
      size: '15.9 MB',
      sha256: '7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f',
      watermark: 'CONFIDENTIAL_APEX_CAPITAL_VANCE',
    },
  ];

  const dueDiligenceWorkstreams = [
    { name: '1. Title, Easements & Survey', status: 'VERIFIED_CLEAR', owner: 'First American Title' },
    { name: '2. Environmental Phase I ESA', status: 'VERIFIED_CLEAR', owner: 'Apex Environmental Engineering' },
    { name: '3. Physical Property Condition Assessment (PCA)', status: 'VERIFIED_CLEAR', owner: 'Sedgwick MEP Partners' },
    { name: '4. Zoning, Building Permits & Certificates of Occupancy', status: 'VERIFIED_CLEAR', owner: 'City Planning Legal Counsel' },
    { name: '5. Historical USALI Operating Statements Audit', status: 'VERIFIED_CLEAR', owner: 'Senior Financial Auditor' },
    { name: '6. Labor Union, CBA & Staff Contracts Review', status: 'VERIFIED_CLEAR', owner: 'Hospitality HR Advisor' },
    { name: '7. Franchise License & Management Agreement Compliance', status: 'VERIFIED_CLEAR', owner: 'Brand Licensing Counsel' },
  ];

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 bg-emerald-500/10">
              Deal Room Active · Project Horizon
            </Badge>
            <Badge variant="outline" className="text-blue-400 border-blue-500/40 bg-blue-500/10">
              Escrow Certified
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Confidential Deal Room & Transaction Command</h1>
          <p className="text-sm text-slate-400">
            Cryptographic NDA Gating, 14-Stage Closing Lifecycle & Phase 16 Onboarding Transition
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            onClick={() => toast.success('Transition handoff payload dispatched to Phase 16 Onboarding Engine')}
          >
            Phase 16 Handoff Dispatched <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="dataroom">Confidential Data Room</TabsTrigger>
          <TabsTrigger value="diligence">Due Diligence (7/7)</TabsTrigger>
          <TabsTrigger value="lifecycle">14-Stage Lifecycle</TabsTrigger>
        </TabsList>

        {/* Data Room Tab */}
        <TabsContent value="dataroom" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-500" />
                    Encrypted Data Room Documents (SHA-256 Fingerprinted)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Protected by NDA clickwrap agreement and user-specific cryptographic watermarks
                  </CardDescription>
                </div>
                <Badge variant="secondary">4 Verified Artifacts</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {sampleDocuments.map((doc) => (
                  <div key={doc.id} className="py-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                    <div className="flex items-start gap-3">
                      <FileText className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {doc.name}
                        </span>
                        <span className="text-slate-500">
                          {doc.category} · {doc.size}
                        </span>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          SHA-256: {doc.sha256}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] text-slate-500 font-mono">
                        Watermark: {doc.watermark}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => toast.info(`Downloaded audit copy of ${doc.name}`)}
                      >
                        <Download className="w-3 h-3 mr-1" /> Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Due Diligence Tab */}
        <TabsContent value="diligence" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    Due Diligence Audit Workstreams (Zero Unresolved Blockers)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Mandatory independent certifications required prior to investment committee submission
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white">7/7 Cleared</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {dueDiligenceWorkstreams.map((ws, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span className="font-medium text-slate-900 dark:text-white">{ws.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-slate-500">Certified by: {ws.owner}</span>
                      <Badge variant="outline" className="text-emerald-600 border-emerald-500/40 bg-emerald-500/10">
                        {ws.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 14-Stage Lifecycle Tab */}
        <TabsContent value="lifecycle" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" />
                14-Stage Acquisition Execution Pipeline
              </CardTitle>
              <CardDescription className="text-xs">
                Sequential transaction progression with escrow closing evidence
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {TRANSACTION_STAGES.map((stage, idx) => {
                  const isSettled = stage === 'CLOSING_ESCROW_SETTLED';
                  const isTransition = stage === 'POST_CLOSE_TRANSITION_COMPLETED';
                  const isPast = idx < 13;

                  return (
                    <div
                      key={stage}
                      className={`p-3 rounded-lg border flex items-center justify-between ${
                        isSettled
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100 font-semibold'
                          : isPast
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                          : 'border-slate-200 dark:border-slate-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isPast || isSettled ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-400" />
                        )}
                        <span>
                          {idx + 1}. {stage.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {isSettled ? 'Certified Escrow' : isPast ? 'Completed' : 'Pending'}
                      </Badge>
                    </div>
                  );
                })}
              </div>

              {/* Escrow Closing Card */}
              <div className="mt-4 p-4 border border-emerald-500/30 bg-emerald-950/20 rounded-lg text-emerald-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-300 text-sm">
                    Escrow Settlement Confirmation: FATCO-NCS-2026-HORIZON-36M
                  </span>
                  <Badge className="bg-emerald-600 text-white">Funds Disbursed: $36,720,000</Badge>
                </div>
                <p className="text-slate-300">
                  Escrow Agent: First American Title Insurance Co. — National Commercial Services. All
                  closing funds wired, title policy issued, and deed recorded. Handoff to Phase 16 Onboarding
                  Engine authorized for Tenant Org: <code>org_apex_horizon_fl</code>.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
