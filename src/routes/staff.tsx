// AI HOTEL OS — PHASE 13 V2
// Mobile Staff Super App & Employee Self-Service Portal (PWA)

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Calendar,
  Clock,
  CheckCircle2,
  FileText,
  Award,
  ShieldCheck,
  User,
  ArrowRightLeft,
  AlertCircle,
  Repeat,
  DollarSign,
  Lock,
  Sparkles,
} from 'lucide-react';

export const Route = createFileRoute('/staff')({
  component: StaffSuperAppPage,
});

function StaffSuperAppPage() {
  const [activeTab, setActiveTab] = useState('schedule');
  const [clockState, setClockState] = useState<'CLOCKED_OUT' | 'CLOCKED_IN' | 'ON_BREAK'>('CLOCKED_OUT');

  const myShifts = [
    {
      date: 'Today, Nov 18',
      time: '07:00 - 15:00',
      role: 'Front Desk Lead',
      department: 'Front Desk',
      isOvernight: false,
    },
    {
      date: 'Tomorrow, Nov 19',
      time: '07:00 - 15:00',
      role: 'Front Desk Lead',
      department: 'Front Desk',
      isOvernight: false,
    },
    {
      date: 'Thursday, Nov 20',
      time: '07:00 - 15:00',
      role: 'Front Desk Lead',
      department: 'Front Desk',
      isOvernight: false,
    },
    {
      date: 'Friday, Nov 21',
      time: 'Rest Day (Mandatory Weekly Rest)',
      role: 'Off',
      department: 'Front Desk',
      isOvernight: false,
    },
  ];

  const handleClockAction = (action: 'CLOCK_IN' | 'CLOCK_OUT' | 'START_BREAK') => {
    if (action === 'CLOCK_IN') {
      setClockState('CLOCKED_IN');
      toast.success('Clock-In recorded with verified geofence at 06:58 AM');
    } else if (action === 'START_BREAK') {
      setClockState('ON_BREAK');
      toast.info('Meal break started (30m statutory break)');
    } else {
      setClockState('CLOCKED_OUT');
      toast.success('Clock-Out recorded successfully. Timesheet updated.');
    }
  };

  const handleRequestSwap = () => {
    toast.success('Shift swap request submitted to marketplace. Awaiting peer acceptance.');
  };

  const handleSubmitDispute = () => {
    toast.success('Attendance correction submitted to supervisor with supporting evidence.');
  };

  return (
    <div className="flex flex-col min-h-screen bg-background max-w-md mx-auto border-x shadow-xl">
      {/* Top Mobile Bar */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
            ER
          </div>
          <div>
            <div className="font-semibold text-xs leading-none">Elena Rostova</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Hotel Delhi · Front Desk</div>
          </div>
        </div>
        <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
          <ShieldCheck className="w-3 h-3 mr-1" /> Cloudflare Edge Verified
        </Badge>
      </div>

      {/* Clock Banner */}
      <div className="p-4 bg-muted/40 border-b">
        <div className="p-3 bg-card border rounded-lg shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-primary" /> Shift Status
            </span>
            <Badge
              variant="outline"
              className={
                clockState === 'CLOCKED_IN'
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                  : clockState === 'ON_BREAK'
                  ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  : 'bg-muted text-muted-foreground'
              }
            >
              {clockState === 'CLOCKED_IN'
                ? 'Clocked In (06:58 AM)'
                : clockState === 'ON_BREAK'
                ? 'On Break (30m)'
                : 'Clocked Out'}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {clockState === 'CLOCKED_OUT' ? (
              <Button size="sm" className="col-span-2 text-xs" onClick={() => handleClockAction('CLOCK_IN')}>
                Clock In (Geofenced)
              </Button>
            ) : clockState === 'CLOCKED_IN' ? (
              <>
                <Button size="sm" variant="outline" className="text-xs" onClick={() => handleClockAction('START_BREAK')}>
                  Start Break
                </Button>
                <Button size="sm" variant="destructive" className="text-xs" onClick={() => handleClockAction('CLOCK_OUT')}>
                  Clock Out
                </Button>
              </>
            ) : (
              <Button size="sm" className="col-span-2 text-xs" onClick={() => handleClockAction('CLOCK_IN')}>
                End Break & Resume Work
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="grid grid-cols-5 bg-muted/40 rounded-none border-b p-1">
          <TabsTrigger value="schedule" className="text-[10px] p-2">
            <Calendar className="w-3.5 h-3.5 mb-0.5" />
            <span>Shifts</span>
          </TabsTrigger>
          <TabsTrigger value="marketplace" className="text-[10px] p-2">
            <Repeat className="w-3.5 h-3.5 mb-0.5" />
            <span>Swaps</span>
          </TabsTrigger>
          <TabsTrigger value="disputes" className="text-[10px] p-2">
            <Clock className="w-3.5 h-3.5 mb-0.5" />
            <span>Punches</span>
          </TabsTrigger>
          <TabsTrigger value="pay" className="text-[10px] p-2">
            <DollarSign className="w-3.5 h-3.5 mb-0.5" />
            <span>Pay & Tips</span>
          </TabsTrigger>
          <TabsTrigger value="support" className="text-[10px] p-2">
            <Lock className="w-3.5 h-3.5 mb-0.5" />
            <span>HR Safe</span>
          </TabsTrigger>
        </TabsList>

        <div className="p-4 flex-1">
          {/* 1. Schedule Tab */}
          <TabsContent value="schedule" className="space-y-3 mt-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Published Roster</span>
              <Badge variant="outline" className="text-[10px]">Nov 18 - Nov 24</Badge>
            </div>

            <div className="space-y-2">
              {myShifts.map((s, idx) => (
                <div key={idx} className="p-3 border rounded-lg bg-card space-y-1 text-xs">
                  <div className="flex items-center justify-between font-semibold">
                    <span>{s.date}</span>
                    <Badge variant="secondary" className="text-[10px]">{s.role}</Badge>
                  </div>
                  <div className="text-muted-foreground">{s.time}</div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* 2. Marketplace Tab */}
          <TabsContent value="marketplace" className="space-y-3 mt-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Shift Exchange Marketplace</span>
              <Button size="sm" variant="outline" className="text-[10px] h-7" onClick={handleRequestSwap}>
                Post Swap Offer
              </Button>
            </div>

            <div className="p-3 border rounded-lg text-xs space-y-2 bg-muted/20">
              <div className="font-semibold text-primary">Open Shift Available</div>
              <div>Banquet Service · Friday 18:00 - 23:00</div>
              <div className="text-[10px] text-muted-foreground">Requirements: Active F&B Service Certification</div>
              <Button size="sm" className="w-full text-xs h-7 mt-1" onClick={() => toast.success('Open shift claim submitted for manager review.')}>
                Claim Shift
              </Button>
            </div>
          </TabsContent>

          {/* 3. Disputes / Punches Tab */}
          <TabsContent value="disputes" className="space-y-3 mt-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Time Discrepancy & Dispute Center</span>
            </div>

            <div className="p-3 border rounded-lg text-xs space-y-2 bg-card">
              <div className="font-semibold">Report Missed Clock-Out</div>
              <p className="text-[10px] text-muted-foreground">
                If your terminal punch was lost due to offline network sync, submit attested time with reason.
              </p>
              <Button size="sm" variant="outline" className="w-full text-xs h-7" onClick={handleSubmitDispute}>
                Submit Correction Request
              </Button>
            </div>
          </TabsContent>

          {/* 4. Pay & Tips Tab */}
          <TabsContent value="pay" className="space-y-3 mt-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Verified Digital Pay Slip</span>
              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600">Reconciled</Badge>
            </div>

            <div className="p-3 border rounded-lg text-xs space-y-2 bg-card">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Regular Hours (80h):</span>
                <span className="font-medium">₹20,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Approved Overtime (6h @ 2.0x):</span>
                <span className="font-medium">₹3,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Restaurant Tip Pool Share:</span>
                <span className="font-medium">₹4,250</span>
              </div>
              <div className="border-t pt-1 flex justify-between font-bold">
                <span>Net Pay:</span>
                <span className="text-emerald-600">₹27,250</span>
              </div>
            </div>
          </TabsContent>

          {/* 5. Support / Confidential HR Tab */}
          <TabsContent value="support" className="space-y-3 mt-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Confidential Workplace Support</span>
            </div>

            <div className="p-3 border rounded-lg text-xs space-y-2 bg-card">
              <div className="font-semibold flex items-center gap-1.5 text-primary">
                <Lock className="w-3.5 h-3.5" /> POSH & Whistleblower Shield
              </div>
              <p className="text-[10px] text-muted-foreground">
                All reports are encrypted and strictly segregated. Your line manager will not be notified or permitted to inspect this file.
              </p>
              <Button size="sm" variant="destructive" className="w-full text-xs h-7" onClick={() => toast.success('Confidential case intake form opened.')}>
                File Confidential Grievance
              </Button>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
