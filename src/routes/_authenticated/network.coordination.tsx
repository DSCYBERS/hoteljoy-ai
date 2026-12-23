// AI HOTEL OS — PHASE 20
// Disruption Command & Cross-Property Coordination Center
// 14-State Guest Re-accommodation, Staff Loans, Shared Assets & Intercompany Settlement

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users2,
  Workflow,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Building,
  UserCheck,
  Receipt,
  FileCheck,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/network/coordination')({
  component: NetworkCoordinationPage,
});

function NetworkCoordinationPage() {
  const [activeTab, setActiveTab] = useState('guest-reacc');
  const [caseStep, setCaseStep] = useState<number>(3); // Step 3: GUEST_CONSENT_REQUIRED
  const [isProcessing, setIsProcessing] = useState(false);

  const handleGrantConsent = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setCaseStep(4); // Advance to RECEIVING_HOTEL_REVIEW
      setIsProcessing(false);
      toast.success('Guest consent verified. Receiving property review requested.');
    }, 600);
  };

  const handleReceivingAccept = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setCaseStep(5); // Advance to COMPLETED_VERIFIED
      setIsProcessing(false);
      toast.success('Receiving property accepted. Canonical PMS bookings synchronized.');
    }, 600);
  };

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Workflow className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Cross-Property Operations Coordination</h1>
            <Badge variant="outline" className="border-primary/40 text-primary bg-primary/10">
              Disruption Recovery
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Guest Re-accommodation · Cross-Property Workforce Loans · Intercompany Folio Clearing
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="guest-reacc">Guest Re-accommodation</TabsTrigger>
          <TabsTrigger value="workforce">Workforce Assistance</TabsTrigger>
        </TabsList>

        <TabsContent value="guest-reacc" className="space-y-4">
          <Card className="border-amber-500/30">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <Badge variant="outline" className="mb-1 text-xs border-amber-500 text-amber-500">
                    DISRUPTION CASE #REACC-9821
                  </Badge>
                  <CardTitle className="text-base">
                    VIP Guest Relocation: Michael Vance (Res #RES-4482)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Source: Hotel A (Manhattan) → Target: Hotel B (Brooklyn) · Water Pipe Remediation
                  </CardDescription>
                </div>
                <Badge
                  className={
                    caseStep === 5
                      ? 'bg-emerald-500 text-white'
                      : 'bg-amber-500 text-white'
                  }
                >
                  {caseStep === 5 ? 'COMPLETED_VERIFIED' : 'GUEST_CONSENT_PENDING'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {/* Stepper */}
              <div className="grid grid-cols-5 gap-2 text-center p-3 bg-muted/40 rounded border">
                <div className="space-y-1">
                  <div className="font-semibold text-emerald-500 flex items-center justify-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Step 1
                  </div>
                  <div className="text-[11px] text-muted-foreground">Disruption Ingested</div>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-emerald-500 flex items-center justify-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Step 2
                  </div>
                  <div className="text-[11px] text-muted-foreground">Legal Scope Verified</div>
                </div>
                <div className="space-y-1">
                  <div
                    className={`font-semibold flex items-center justify-center gap-1 ${
                      caseStep >= 3 ? 'text-primary' : 'text-muted-foreground'
                    }`}
                  >
                    Step 3
                  </div>
                  <div className="text-[11px] text-muted-foreground">Guest Consent</div>
                </div>
                <div className="space-y-1">
                  <div
                    className={`font-semibold flex items-center justify-center gap-1 ${
                      caseStep >= 4 ? 'text-primary' : 'text-muted-foreground'
                    }`}
                  >
                    Step 4
                  </div>
                  <div className="text-[11px] text-muted-foreground">Hotel B Acceptance</div>
                </div>
                <div className="space-y-1">
                  <div
                    className={`font-semibold flex items-center justify-center gap-1 ${
                      caseStep >= 5 ? 'text-emerald-500' : 'text-muted-foreground'
                    }`}
                  >
                    Step 5
                  </div>
                  <div className="text-[11px] text-muted-foreground">Canonical PMS Sync</div>
                </div>
              </div>

              {/* Action Panels */}
              {caseStep === 3 && (
                <div className="p-4 border rounded bg-background space-y-3">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-medium">
                    <AlertTriangle className="h-4 w-4" />
                    Guest Consent Required Prior to Reservation Transfer
                  </div>
                  <p className="text-muted-foreground">
                    In compliance with the NIST Privacy Framework and Phase 12 Guest Experience Cloud, guest records and bookings cannot be transferred without registered guest approval.
                  </p>
                  <Button size="sm" onClick={handleGrantConsent} disabled={isProcessing}>
                    <UserCheck className="h-4 w-4 mr-2" />
                    Register Verified Guest Consent Token
                  </Button>
                </div>
              )}

              {caseStep === 4 && (
                <div className="p-4 border rounded bg-background space-y-3">
                  <div className="flex items-center gap-2 text-primary font-medium">
                    <Building className="h-4 w-4" />
                    Hotel B (Receiving Property) Confirmation Required
                  </div>
                  <p className="text-muted-foreground">
                    Hotel B has 25 clean Ocean/Water View Suites available. Receiving GM must sign off on rate differential absorption ($0 to guest, billed to Intercompany Account).
                  </p>
                  <Button size="sm" onClick={handleReceivingAccept} disabled={isProcessing}>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Accept Guest Transfer & Allocate Room 304
                  </Button>
                </div>
              )}

              {caseStep === 5 && (
                <div className="p-4 border border-emerald-500/40 rounded bg-emerald-500/5 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Re-accommodation Verified & Completed
                  </div>
                  <p className="text-muted-foreground">
                    New PMS Reservation created at Hotel B (#RES-8821). Source booking at Hotel A updated with relocation voucher. Intercompany clearing folio ref: FOLIO-CLEAR-9921.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workforce" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cross-Property Workforce Resource Sharing</CardTitle>
              <CardDescription className="text-xs">
                Temporary staffing loan requests subject to labor law, rest intervals, and manager approvals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="p-3 border rounded bg-muted/30 space-y-2">
                <div className="flex justify-between items-center font-medium">
                  <span>Req #WF-1092: Senior Maintenance Engineer (Boiler Cert)</span>
                  <Badge variant="outline" className="text-emerald-500 border-emerald-500">
                    APPROVED
                  </Badge>
                </div>
                <p className="text-muted-foreground text-[11px]">
                  Loan: Hotel C → Hotel A · Worker: Marcus Chen · 11h rest verified · Both GMs approved.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
