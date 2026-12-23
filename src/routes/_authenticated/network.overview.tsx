// AI HOTEL OS — PHASE 20
// Global Group Command Center & Portfolio Map
// Multi-Property Operating State, Digital Twin Health, Relationship Graph & Disruption Monitor

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Globe2,
  Building2,
  ShieldCheck,
  AlertTriangle,
  Activity,
  Layers,
  ArrowUpRight,
  TrendingUp,
  Workflow,
  Zap,
  CheckCircle2,
  RefreshCw,
  Compass,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/network/overview')({
  component: NetworkOverviewPage,
});

interface PropertySummaryCard {
  id: string;
  name: string;
  location: string;
  region: string;
  keys: number;
  occupancy: number;
  health: 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'DEGRADED';
  relationship: string;
  activeIncidents: number;
}

const FIVE_HOTELS: PropertySummaryCard[] = [
  {
    id: 'hotel_a',
    name: 'Apex Grand Manhattan',
    location: 'New York, USA',
    region: 'US-EAST',
    keys: 120,
    occupancy: 75.0,
    health: 'WARNING',
    relationship: 'COMMON_OWNERSHIP',
    activeIncidents: 1,
  },
  {
    id: 'hotel_b',
    name: 'Apex Riverside Brooklyn',
    location: 'New York, USA',
    region: 'US-EAST',
    keys: 90,
    occupancy: 72.2,
    health: 'HEALTHY',
    relationship: 'COMMON_OWNERSHIP',
    activeIncidents: 0,
  },
  {
    id: 'hotel_c',
    name: 'Apex Oceanfront Resort',
    location: 'Miami, USA',
    region: 'US-EAST',
    keys: 150,
    occupancy: 73.3,
    health: 'HEALTHY',
    relationship: 'SHARED_SERVICES',
    activeIncidents: 0,
  },
  {
    id: 'hotel_d',
    name: 'Apex Boutique Historic',
    location: 'Boston, USA',
    region: 'US-EAST',
    keys: 80,
    occupancy: 81.3,
    health: 'HEALTHY',
    relationship: 'LIMITED_COLLABORATION',
    activeIncidents: 0,
  },
  {
    id: 'hotel_e',
    name: 'Apex Alpine Continental',
    location: 'Zurich, Switzerland',
    region: 'EU-CENTRAL',
    keys: 200,
    occupancy: 75.0,
    health: 'HEALTHY',
    relationship: 'MANAGEMENT_AGREEMENT',
    activeIncidents: 0,
  },
];

function NetworkOverviewPage() {
  const [activeTab, setActiveTab] = useState('portfolio');
  const [properties, setProperties] = useState<PropertySummaryCard[]>(FIVE_HOTELS);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshTwin = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success('Network Digital Twin state refreshed across 5 properties.');
    }, 600);
  };

  const totalKeys = properties.reduce((acc, p) => acc + p.keys, 0);
  const avgOccupancy = (
    properties.reduce((acc, p) => acc + p.occupancy * p.keys, 0) / totalKeys
  ).toFixed(1);

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Globe2 className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Global Hospitality Network Overview</h1>
            <Badge variant="outline" className="border-emerald-500/40 text-emerald-500 bg-emerald-500/10">
              Phase 20 Operational
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Apex Luxury Hotel Collection · 5 Properties · 640 Keys · Multi-Region Data Planes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefreshTwin} disabled={isRefreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Sync Digital Twin
          </Button>
          <Button size="sm">
            <Workflow className="h-4 w-4 mr-2" />
            Launch Coordination Case
          </Button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              Portfolio Available Keys
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{totalKeys}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Across 5 participating properties
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              Weighted Group Occupancy
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {avgOccupancy}%
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Calculated via certified Phase 14 formulas
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              Active Network Incidents
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-amber-600 dark:text-amber-400">1</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Hotel A: Water Pipe Reroute (15 keys)
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              Trust Gateway Status
              <ShieldCheck className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-primary">ENFORCING</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Zero cross-tenant leaks · Fail Closed
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="portfolio">Participating Hotels</TabsTrigger>
          <TabsTrigger value="relationships">Relationship Graph</TabsTrigger>
          <TabsTrigger value="incidents">Cluster Incidents</TabsTrigger>
        </TabsList>

        <TabsContent value="portfolio" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {properties.map((p) => (
              <Card key={p.id} className="shadow-sm hover:border-primary/50 transition-colors">
                <CardHeader className="p-4 pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-base font-semibold">{p.name}</CardTitle>
                      <CardDescription className="text-xs">{p.location}</CardDescription>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        p.health === 'HEALTHY'
                          ? 'border-emerald-500/40 text-emerald-500 bg-emerald-500/10'
                          : 'border-amber-500/40 text-amber-500 bg-amber-500/10'
                      }
                    >
                      {p.health}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b">
                    <span className="text-muted-foreground">Region Data Plane</span>
                    <span className="font-mono font-medium">{p.region}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b">
                    <span className="text-muted-foreground">Keys / Occupancy</span>
                    <span className="font-medium">
                      {p.keys} keys · {p.occupancy}%
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b">
                    <span className="text-muted-foreground">Legal Relationship</span>
                    <span className="font-mono text-[11px]">{p.relationship}</span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="text-muted-foreground">Digital Twin Link</span>
                    <span className="text-emerald-500 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="h-3 w-3" /> Live Synced
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="relationships" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Governed Organization & Legal Entity Graph</CardTitle>
              <CardDescription className="text-xs">
                Verified contractual relationships governing permitted cross-property coordination.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="p-3 border rounded-lg bg-muted/40 space-y-2">
                <div className="flex items-center justify-between font-semibold">
                  <span>Hotel A ⟷ Hotel B</span>
                  <Badge variant="outline">COMMON_OWNERSHIP</Badge>
                </div>
                <p className="text-muted-foreground text-[11px]">
                  Contract: AGR-APEX-OWN-2026-001 · Full shared operations, joint inventory re-accommodation permitted.
                </p>
              </div>

              <div className="p-3 border rounded-lg bg-muted/40 space-y-2">
                <div className="flex items-center justify-between font-semibold">
                  <span>Hotel A ⟷ Hotel C</span>
                  <Badge variant="outline">SHARED_SERVICES</Badge>
                </div>
                <p className="text-muted-foreground text-[11px]">
                  Contract: AGR-APEX-SRV-2026-002 · Cross-property workforce assistance and equipment loan permitted.
                </p>
              </div>

              <div className="p-3 border rounded-lg bg-muted/40 space-y-2">
                <div className="flex items-center justify-between font-semibold">
                  <span>Hotel A ⟷ Hotel D</span>
                  <Badge variant="outline">LIMITED_COLLABORATION</Badge>
                </div>
                <p className="text-muted-foreground text-[11px]">
                  Contract: AGR-APEX-COLLAB-2026-003 · Separate legal entity; intercompany financial clearance required.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="incidents" className="space-y-4">
          <Card className="border-amber-500/30">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base text-amber-600 dark:text-amber-400">
                    Active Cluster Incident: INC-9821
                  </CardTitle>
                  <CardDescription className="text-xs">Hotel A: Water Pipe Reroute & Valve Leak</CardDescription>
                </div>
                <Badge variant="destructive">HIGH SEVERITY</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-muted-foreground">
                15 keys in East Wing (Floors 3–4) incapacitated for 48 hours. Digital Twin updated available inventory from 30 to 15.
              </p>
              <div className="p-3 bg-muted/30 rounded border flex items-center justify-between">
                <span>Coordination Recommendation: Re-accommodate 6 affected VIP arrivals at Hotel B.</span>
                <Button size="sm" variant="outline">
                  View Re-accommodation Workflow
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
