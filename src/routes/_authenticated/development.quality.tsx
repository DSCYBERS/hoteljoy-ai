// AI HOTEL OS — PHASE 22
// Field Quality, Hold Points & Nonconformance (NCR) Command Center
// Inspector Credential Verification, Stop-Work Authority & Verified Defect Remediation

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Camera,
  HardHat,
  Lock,
  Building,
  Wrench,
  Sparkles,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/development/quality')({
  component: DevelopmentQualityPage,
});

function DevelopmentQualityPage() {
  const [selectedTab, setSelectedTab] = useState('holdpoints');

  const holdPoints = [
    {
      id: 'hp_01',
      title: 'Structural Concrete Pour (Level 4 Deck)',
      type: 'Structural Integrity',
      requiredRole: 'STRUCTURAL_ENGINEER',
      inspector: 'Marcus Brody, PE',
      status: 'RELEASED',
      evidence: 'REBAR-INSP-2026-LVL4-PASS',
    },
    {
      id: 'hp_02',
      title: 'Main Switchgear Primary Energization',
      type: 'High-Voltage Electrical',
      requiredRole: 'MASTER_ELECTRICIAN',
      inspector: 'City Power & Light Authority',
      status: 'RELEASED',
      evidence: 'UTILITY-MTR-ENERG-994',
    },
    {
      id: 'hp_03',
      title: 'Standpipe & Sprinkler Hydrostatic Test (200 psi)',
      type: 'Life-Safety Fire Protection',
      requiredRole: 'FIRE_MARSHAL',
      inspector: 'Capt. David Torres, MDFR',
      status: 'RELEASED',
      evidence: 'MDFR-PERMIT-FIRE-2026-991',
    },
    {
      id: 'hp_04',
      title: 'Passenger Elevator Hoistway Safety Brake Release',
      type: 'Vertical Transport',
      requiredRole: 'ELEVATOR_INSPECTOR',
      inspector: 'State Bureau of Elevator Safety',
      status: 'RELEASED',
      evidence: 'FL-STATE-ELEV-CERT-2026-44',
    },
  ];

  const defects = [
    {
      id: 'DEF-204-01',
      room: 'Room 204',
      system: 'MEP_HVAC',
      severity: 'CRITICAL_LIFE_SAFETY',
      title: 'Smoke damper actuator cable disconnected in ceiling plenum',
      contractor: 'Coastal Atlantic Construction',
      reinspectedBy: 'Sarah Klein, QA/QC Lead',
      status: 'VERIFIED_CLOSED',
      notes: 'Actuator reconnected and tested under alarm interlock; full 90-degree seal verified.',
    },
    {
      id: 'DEF-312-02',
      room: 'Room 312',
      system: 'INTERIOR_FINISH',
      severity: 'MINOR_COSMETIC',
      title: 'Baseboard caulk gap near entryway closet',
      contractor: 'Coastal Atlantic Construction',
      reinspectedBy: 'Sarah Klein, QA/QC Lead',
      status: 'VERIFIED_CLOSED',
      notes: 'Recaulked and painted to specification.',
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 bg-emerald-500/10">
              Zero Open Critical Defects
            </Badge>
            <Badge variant="outline" className="text-blue-400 border-blue-500/40 bg-blue-500/10">
              Hold Points 100% Released
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Construction Safety, Hold Points & Quality NCRs</h1>
          <p className="text-sm text-slate-400">
            Inspector Credential Validation, Nonconformance Tracking & Stop-Work Authority Protection
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid grid-cols-2 w-full max-w-sm">
          <TabsTrigger value="holdpoints">Mandatory Hold Points (4/4)</TabsTrigger>
          <TabsTrigger value="ncrs">Defect & NCR Registry</TabsTrigger>
        </TabsList>

        {/* Hold Points Tab */}
        <TabsContent value="holdpoints" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    Mandatory Safety-Critical Hold Points (Zero AI Overrides)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Downstream construction activities require formal, documented sign-off by licensed inspectors
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white">4/4 Released</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {holdPoints.map((hp) => (
                  <div key={hp.id} className="py-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {hp.title}
                        </span>
                        <span className="text-slate-500">
                          Discipline: {hp.type} · Required Authority: <code>{hp.requiredRole}</code>
                        </span>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          Evidence Reference: {hp.evidence} (Witnessed by {hp.inspector})
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-emerald-600 border-emerald-500/40 bg-emerald-500/10">
                      Verified Released
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* NCR Tab */}
        <TabsContent value="ncrs" className="space-y-4 mt-4">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-amber-500" />
                    Defect & Nonconformance (NCR) Audit Log
                  </CardTitle>
                  <CardDescription className="text-xs">
                    All critical defects require verified reinspection prior to guestroom or commissioning release
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white">100% Remediated</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {defects.map((def) => (
                  <div key={def.id} className="py-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          [{def.id}] {def.room}
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            def.severity === 'CRITICAL_LIFE_SAFETY'
                              ? 'text-red-500 border-red-500/40 bg-red-500/10 text-[10px]'
                              : 'text-slate-500 text-[10px]'
                          }
                        >
                          {def.severity}
                        </Badge>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 font-medium">{def.title}</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">{def.notes}</p>
                      <span className="text-[10px] text-slate-400 block mt-1">
                        Contractor: {def.contractor} · Reinspected & Verified by: {def.reinspectedBy}
                      </span>
                    </div>
                    <Badge className="bg-emerald-600 text-white">Verified Closed</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
