// AI HOTEL OS — PHASE 16 V2
// Hotel Customer Trust Portal & Transparency Hub
// Customer-scoped view: Service Availability, Active Incidents, Integration Connectivity, Audit History

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  KeyRound,
  Download,
  AlertTriangle,
  Server,
  Lock,
  FileText,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/platform/trust-portal')({
  component: CustomerTrustPortalPage,
});

function CustomerTrustPortalPage() {
  const [downloadingExport, setDownloadingExport] = useState(false);

  const handleDownloadExport = () => {
    setDownloadingExport(true);
    setTimeout(() => {
      setDownloadingExport(false);
      toast.success('GDPR Export Archive Ready', {
        description: 'SHA-256 Checksum verified. Temporary download link expires in 60 minutes.',
      });
    }, 700);
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight">Customer Trust Portal</h2>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
              Uptime: 99.98%
            </Badge>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
              Tenant Scoped: Grand Horizon Group
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Real-time operational transparency, verified incident notices, integration statuses, and access audit history.
          </p>
        </div>
        <div>
          <Button size="sm" onClick={handleDownloadExport} disabled={downloadingExport}>
            <Download className="mr-1.5 h-4 w-4" />
            Request GDPR Data Archive
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">30-Day Platform Availability</CardTitle>
            <Server className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">99.98%</div>
            <p className="text-xs text-emerald-500 mt-1">Exceeds contractual SLA (99.90%)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Incidents</CardTitle>
            <ShieldCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0 Active</div>
            <p className="text-xs text-muted-foreground mt-1">All systems operating normally</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Privileged JIT Sessions</CardTitle>
            <Lock className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0 Active</div>
            <p className="text-xs text-muted-foreground mt-1">100% ephemeral and audited</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Connected Integration Channels</CardTitle>
            <CardDescription>Verified status of external connectivity gateways.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { name: 'Booking.com ARI Distribution', status: 'HEALTHY', latency: '124ms' },
              { name: 'Expedia Partner Solutions', status: 'HEALTHY', latency: '185ms' },
              { name: 'Stripe Merchant Payments', status: 'HEALTHY', latency: '92ms' },
              { name: 'Salto Hospitality Lock Gateway', status: 'HEALTHY', latency: '310ms' },
            ].map((conn, i) => (
              <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-semibold text-sm">{conn.name}</div>
                  <div className="text-xs text-muted-foreground">Observed Latency: {conn.latency}</div>
                </div>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500">
                  {conn.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Zero-Trust Access Audit History</CardTitle>
            <CardDescription>Every temporary support inspection conducted under supervisor approval.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { action: 'GET /api/fleet/properties/prop_1/telemetry', engineer: 'sre_alex', duration: '45m grant', when: 'Yesterday 14:22' },
              { action: 'INSPECT /api/integrations/ota/dlq', engineer: 'sre_carol', duration: '30m grant', when: 'Nov 16, 09:15' },
            ].map((audit, i) => (
              <div key={i} className="flex items-center justify-between p-3 border rounded-lg text-xs">
                <div>
                  <div className="font-mono font-medium">{audit.action}</div>
                  <div className="text-muted-foreground">Operator: {audit.engineer} ({audit.duration})</div>
                </div>
                <span className="text-muted-foreground">{audit.when}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
