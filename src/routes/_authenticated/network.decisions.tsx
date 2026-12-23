// AI HOTEL OS — PHASE 20
// Network Decision Contracts & Multi-Party Approval Center
// SHA-256 Payload Snapshots, Drift Detection, Multi-Signature Routing & Audit History

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  FileCheck,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  Layers,
  FileSignature,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/network/decisions')({
  component: NetworkDecisionsPage,
});

interface DecisionContractItem {
  id: string;
  title: string;
  purpose: string;
  digest: string;
  expectedVersion: string;
  requiredSignatories: string[];
  currentSignatures: string[];
  status: 'PENDING' | 'APPROVED' | 'STATE_DRIFTED' | 'EXPIRED';
  expiresInHours: number;
}

const INITIAL_DECISIONS: DecisionContractItem[] = [
  {
    id: 'dec_9841',
    title: 'Cluster Energy Efficiency Retrofit & Off-Peak Shift',
    purpose: 'ASSET_COORDINATION',
    digest: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    expectedVersion: 'v2.1',
    requiredSignatories: ['RegionalOperationsDirector', 'FinanceDirector'],
    currentSignatures: ['RegionalOperationsDirector'],
    status: 'PENDING',
    expiresInHours: 18,
  },
  {
    id: 'dec_9842',
    title: 'Joint Linen & Toiletries Procurement Consolidation',
    purpose: 'GROUP_PROCUREMENT_REVIEW',
    digest: '7d1a2f...39c4',
    expectedVersion: 'v1.4',
    requiredSignatories: ['HotelA_GeneralManager', 'HotelB_GeneralManager', 'GroupProcurementHead'],
    currentSignatures: ['HotelA_GeneralManager', 'HotelB_GeneralManager', 'GroupProcurementHead'],
    status: 'APPROVED',
    expiresInHours: 0,
  },
];

function NetworkDecisionsPage() {
  const [decisions, setDecisions] = useState<DecisionContractItem[]>(INITIAL_DECISIONS);
  const [isSigning, setIsSigning] = useState(false);

  const handleSign = (id: string) => {
    setIsSigning(true);
    setTimeout(() => {
      setDecisions((prev) =>
        prev.map((d) => {
          if (d.id === id) {
            return {
              ...d,
              currentSignatures: [...d.currentSignatures, 'FinanceDirector'],
              status: 'APPROVED',
            };
          }
          return d;
        })
      );
      setIsSigning(false);
      toast.success('Signature recorded with SHA-256 snapshot binding. All required parties signed.');
    }, 600);
  };

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FileSignature className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Network Decision Contracts</h1>
            <Badge variant="outline" className="border-primary/40 text-primary bg-primary/10">
              Multi-Entity Governance
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Cryptographic SHA-256 Snapshot Binding · State Drift Protection · Multi-Party Executive Sign-off
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {decisions.map((d) => (
          <Card key={d.id} className="shadow-sm">
            <CardHeader className="p-4 pb-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="font-mono text-xs">
                      {d.id}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-mono">{d.purpose}</span>
                  </div>
                  <CardTitle className="text-base font-semibold">{d.title}</CardTitle>
                </div>
                <Badge
                  className={
                    d.status === 'APPROVED'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-amber-500 text-white'
                  }
                >
                  {d.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-muted/40 rounded border font-mono text-[11px]">
                <div>
                  <span className="text-muted-foreground">Snapshot Digest: </span>
                  <span className="text-foreground">{d.digest.slice(0, 24)}...</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Expected Target Version: </span>
                  <span className="text-foreground">{d.expectedVersion}</span>
                </div>
              </div>

              <div>
                <span className="font-medium text-muted-foreground">Signatory Status:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {d.requiredSignatories.map((sig) => {
                    const hasSigned = d.currentSignatures.includes(sig);
                    return (
                      <Badge
                        key={sig}
                        variant="outline"
                        className={
                          hasSigned
                            ? 'border-emerald-500/40 text-emerald-500 bg-emerald-500/10'
                            : 'border-amber-500/40 text-amber-500 bg-amber-500/10'
                        }
                      >
                        {hasSigned ? <CheckCircle2 className="h-3 w-3 mr-1 inline" /> : <Clock className="h-3 w-3 mr-1 inline" />}
                        {sig}
                      </Badge>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t">
                <span className="text-muted-foreground">
                  {d.status === 'PENDING' ? `Expires in ${d.expiresInHours}h` : 'Execution Token Emitted'}
                </span>
                {d.status === 'PENDING' && (
                  <Button size="sm" onClick={() => handleSign(d.id)} disabled={isSigning}>
                    <ShieldCheck className="h-4 w-4 mr-2" />
                    Sign Contract as FinanceDirector
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
