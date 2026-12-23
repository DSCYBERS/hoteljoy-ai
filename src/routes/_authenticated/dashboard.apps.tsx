// AI HOTEL OS — PHASE 18
// Hotel Admin App Store & Installed Integrations
// App Discovery, Scoped Consent, Property Targeting, Extension Views & Lifecycle Management

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Grid,
  CheckCircle2,
  Lock,
  ExternalLink,
  Shield,
  Trash2,
  PauseCircle,
  PlayCircle,
  Sparkles,
  Info,
  Sliders,
  Store,
  Layers,
  BarChart3,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/apps')({
  component: HotelAppsDashboardPage,
});

interface AppListing {
  appId: string;
  name: string;
  publisher: string;
  version: string;
  category: string;
  pricing: string;
  description: string;
  scopes: string[];
  installed: boolean;
}

const CATALOG_APPS: AppListing[] = [
  {
    appId: 'app_hotel_operations_insights',
    name: 'Hotel Operations Insights',
    publisher: 'HotelJoy Official',
    version: '1.0.0',
    category: 'Analytics & Operations',
    pricing: 'Free Included',
    description: 'Executive operational summary and housekeeping efficiency dashboard for hotel leadership.',
    scopes: ['hotel.reservations.summary.read', 'hotel.housekeeping.summary.read'],
    installed: true,
  },
  {
    appId: 'app_smart_thermostat_iot',
    name: 'EcoStay Climate Control IoT',
    publisher: 'GreenLodging Technologies',
    version: '2.0.4',
    category: 'IoT & Energy',
    pricing: '$2.00 / room / mo',
    description: 'Smart thermostat automation linked to guest check-in/out schedules to lower energy consumption by 25%.',
    scopes: ['hotel.rooms.status.read'],
    installed: false,
  },
  {
    appId: 'app_guest_sms_messaging',
    name: 'GuestArrival SMS & WhatsApp Hub',
    publisher: 'OmniHospitality Inc',
    version: '1.5.0',
    category: 'Guest Experience',
    pricing: '$79.00 / month flat',
    description: 'Automated 2-way SMS check-in instructions, Wi-Fi details, and feedback surveys.',
    scopes: ['hotel.guests.contact.read', 'hotel.reservations.read'],
    installed: false,
  },
];

function HotelAppsDashboardPage() {
  const [activeTab, setActiveTab] = useState('installed');
  const [apps, setApps] = useState<AppListing[]>(CATALOG_APPS);
  const [selectedAppForInstall, setSelectedAppForInstall] = useState<AppListing | null>(null);

  const handleInstall = (app: AppListing) => {
    setSelectedAppForInstall(app);
  };

  const confirmInstall = () => {
    if (!selectedAppForInstall) return;
    setApps((prev) =>
      prev.map((a) => (a.appId === selectedAppForInstall.appId ? { ...a, installed: true } : a))
    );
    toast.success(`Installed ${selectedAppForInstall.name} with scoped consent.`);
    setSelectedAppForInstall(null);
    setActiveTab('installed');
  };

  const handleUninstall = (appId: string) => {
    setApps((prev) =>
      prev.map((a) => (a.appId === appId ? { ...a, installed: false } : a))
    );
    toast.info(`Application uninstalled. OAuth access token revoked and data cleared.`);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Store className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Hotel Apps & Integrations</h1>
            <Badge variant="outline" className="border-primary text-primary">
              Property App Store
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Discover verified third-party applications, manage permissions, and preview embedded operational extensions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="px-3 py-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-500" />
            <span>Least Privilege Scope Enforcement</span>
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-3 w-full md:w-auto">
          <TabsTrigger value="installed">Installed Integrations</TabsTrigger>
          <TabsTrigger value="discover">Discover Catalog</TabsTrigger>
          <TabsTrigger value="extension-preview">Live Extension View</TabsTrigger>
        </TabsList>

        {/* Tab 1: Installed */}
        <TabsContent value="installed" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {apps
              .filter((a) => a.installed)
              .map((app) => (
                <Card key={app.appId} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{app.name}</CardTitle>
                        <CardDescription className="text-xs mt-0.5">
                          Published by <span className="font-medium text-foreground">{app.publisher}</span> · v{app.version}
                        </CardDescription>
                      </div>
                      <Badge variant="default" className="bg-emerald-600">
                        Active
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">{app.description}</p>
                    <div className="space-y-1.5 pt-2 border-t text-xs">
                      <div className="font-semibold text-foreground flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-blue-500" />
                        Consented Permissions:
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {app.scopes.map((s) => (
                          <Badge key={s} variant="outline" className="font-mono text-[10px]">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t">
                      <Button variant="outline" size="sm" onClick={() => toast.info('App settings opened.')}>
                        <Sliders className="w-3.5 h-3.5 mr-1" />
                        Configure
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleUninstall(app.appId)}
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" />
                        Uninstall
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </TabsContent>

        {/* Tab 2: Discover Catalog */}
        <TabsContent value="discover" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {apps.map((app) => (
              <Card key={app.appId} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-base">{app.name}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">{app.publisher}</CardDescription>
                    </div>
                    <Badge variant="outline">{app.pricing}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-muted-foreground">{app.description}</p>
                  <div className="text-xs space-y-1">
                    <span className="font-medium text-foreground">Category:</span> {app.category}
                  </div>
                  <div className="pt-2 border-t">
                    {app.installed ? (
                      <Button variant="secondary" size="sm" className="w-full" disabled>
                        <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-500" />
                        Already Installed
                      </Button>
                    ) : (
                      <Button size="sm" className="w-full" onClick={() => handleInstall(app)}>
                        Install App
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Tab 3: Extension Preview (Hotel Operations Insights Reference App) */}
        <TabsContent value="extension-preview" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-primary" />
                    Embedded UI Extension: Hotel Operations Insights
                  </CardTitle>
                  <CardDescription>
                    Rendered inside a secure, sandboxed iframe host with strict postMessage schema validation.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-emerald-600 border-emerald-400">
                  Sandboxed Iframe Active
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {/* Simulated Sandboxed Iframe Container */}
              <div className="border-2 border-dashed rounded-lg p-6 bg-muted/40 space-y-4">
                <div className="flex justify-between items-center border-b pb-3 text-xs text-muted-foreground font-mono">
                  <span>origin: https://apps.hoteljoy.ai</span>
                  <span>sandbox="allow-scripts allow-forms"</span>
                  <span>CSP: frame-ancestors 'self'</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-background border rounded-lg shadow-sm">
                    <div className="text-xs text-muted-foreground uppercase font-medium">Occupancy Rate</div>
                    <div className="text-2xl font-bold mt-1 text-emerald-600">88.5%</div>
                    <div className="text-xs text-muted-foreground mt-1">42 Arrivals · 38 Departures</div>
                  </div>
                  <div className="p-4 bg-background border rounded-lg shadow-sm">
                    <div className="text-xs text-muted-foreground uppercase font-medium">Housekeeping Turnaround</div>
                    <div className="text-2xl font-bold mt-1 text-blue-600">28 min</div>
                    <div className="text-xs text-muted-foreground mt-1">65 Cleaned · 8 Dirty Remaining</div>
                  </div>
                  <div className="p-4 bg-background border rounded-lg shadow-sm">
                    <div className="text-xs text-muted-foreground uppercase font-medium">Maintenance Tickets</div>
                    <div className="text-2xl font-bold mt-1 text-amber-600">2 Open</div>
                    <div className="text-xs text-muted-foreground mt-1">Average resolution: 45 min</div>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground flex items-center gap-1.5 pt-2">
                  <Info className="w-4 h-4 text-blue-500" />
                  <span>
                    This UI extension accesses aggregated summaries only. Direct PMS database access and live OTA ARI manipulation are strictly prohibited.
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Consent Modal Simulation */}
      {selectedAppForInstall && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full shadow-lg border">
            <CardHeader>
              <CardTitle className="text-lg">Authorize {selectedAppForInstall.name}</CardTitle>
              <CardDescription>
                Review requested permissions before granting access to property data.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 bg-muted rounded-md text-xs space-y-1">
                <span className="font-semibold text-foreground">Requested Permissions:</span>
                <ul className="list-disc list-inside space-y-1 pt-1 text-muted-foreground">
                  {selectedAppForInstall.scopes.map((s) => (
                    <li key={s} className="font-mono">{s}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-md text-xs text-emerald-800 dark:text-emerald-300">
                Zero OTA ARI write scopes requested. Live channel distribution is untouched.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedAppForInstall(null)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={confirmInstall}>
                  Consent & Install
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
