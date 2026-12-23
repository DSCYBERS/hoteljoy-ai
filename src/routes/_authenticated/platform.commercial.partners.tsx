// AI HOTEL OS — PHASE 17
// Commercial Partner Network & Reseller Distribution Command
// Managing referral attribution, reseller tiers, and collection-gated commissions

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  ShieldCheck,
  DollarSign,
  TrendingUp,
  FileCheck,
  AlertCircle,
  CheckCircle2,
  Building,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/platform/commercial/partners')({
  component: CommercialPartnersCommandPage,
});

function CommercialPartnersCommandPage() {
  const [partners] = useState([
    {
      id: 'prt_emea_01',
      name: 'Alpine Hospitality Consulting Group',
      type: 'REFERRAL_PARTNER',
      tier: 'PLATINUM',
      territory: 'DACH Region (Germany, Austria, Switzerland)',
      rate: '15%',
      referredCount: 8,
      status: 'ACTIVE',
    },
    {
      id: 'prt_apac_02',
      name: 'Pacific Rim Hotel Solutions Ltd',
      type: 'AUTHORIZED_RESELLER',
      tier: 'GOLD',
      territory: 'Southeast Asia (Singapore, Thailand, Vietnam)',
      rate: '20%',
      referredCount: 14,
      status: 'ACTIVE',
    },
    {
      id: 'prt_amer_03',
      name: 'Coastal Hospitality Systems Inc',
      type: 'IMPLEMENTATION_PARTNER',
      tier: 'SILVER',
      territory: 'North America (US West Coast)',
      rate: '10%',
      referredCount: 5,
      status: 'ACTIVE',
    },
  ]);

  return (
    <div className="container mx-auto p-6 space-y-6 max-w-7xl">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Partner Distribution Network</h1>
            <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30">
              Phase 17 Commercial
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Authorized Hospitality Resellers, Referral Partners, Territory Permissions & Collection-Gated Commissions
          </p>
        </div>
        <Button onClick={() => toast.success('New Partner Onboarding Workflow Initiated')}>
          <Building className="h-4 w-4 mr-2" />
          Register New Commercial Partner
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Active Partners</CardDescription>
            <CardTitle className="text-2xl font-bold">42</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across 18 international territories
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Attributed Pipeline</CardDescription>
            <CardTitle className="text-2xl font-bold">$1,240,000</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            32% of total enterprise sales pipeline
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Accrued Commissions</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">$68,400</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Gated on verified customer cash collection
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Authorized Commercial Partners</CardTitle>
          <CardDescription>Verified agreements, assigned territories, and commission schedules</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {partners.map((partner) => (
            <div key={partner.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-lg border bg-card/50 gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{partner.name}</span>
                  <Badge variant="outline" className="text-xs font-mono">{partner.tier}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  Type: {partner.type} · Territory: {partner.territory}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {partner.rate} Commission
                  </div>
                  <div className="text-[11px] text-muted-foreground">{partner.referredCount} deals closed</div>
                </div>
                <Button variant="outline" size="sm" onClick={() => toast.info(`Viewing Partner Statement for ${partner.name}`)}>
                  Statement
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
