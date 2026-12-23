import { useMemo, useState } from "react";
import { Building2, Check, ChevronRight, Users, BedDouble, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type AccessTier = "STARTER" | "GROWTH" | "SCALE" | "ENTERPRISE";

export type AccessProfile = {
  completed: true;
  propertyName: string;
  hotelCount: number;
  roomCount: number;
  staffCount: number;
  requirements: string[];
  tier: AccessTier;
  limits: { hotels: number; rooms: number; staff: number };
  enabledModules: string[];
  completedAt: string;
};

const PROFILE_KEY_PREFIX = "hoteljoy:first-login-profile:";

export function getAccessProfileKey(identity: string) {
  return `${PROFILE_KEY_PREFIX}${identity}`;
}

export function readAccessProfile(identity: string): AccessProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(getAccessProfileKey(identity)) || "null");
    return parsed?.completed === true ? parsed as AccessProfile : null;
  } catch {
    return null;
  }
}

const REQUIREMENTS = [
  ["operations", "Daily hotel operations"],
  ["reservations", "Reservations and guest records"],
  ["revenue", "Revenue and rate intelligence"],
  ["staff", "Staff, roles and attendance"],
  ["distribution", "OTA and channel distribution"],
  ["guestExperience", "Guest messaging and concierge"],
] as const;

function getRecommendation(hotels: number, rooms: number, staff: number): {
  tier: AccessTier;
  limits: AccessProfile["limits"];
  modules: string[];
} {
  if (hotels > 25 || rooms > 5000 || staff > 2000) {
    return {
      tier: "ENTERPRISE",
      limits: { hotels: 1000, rooms: 100000, staff: 100000 },
      modules: ["operations", "reservations", "revenue", "staff", "distribution", "guestExperience", "analytics", "automation", "centralReservations", "portfolioGovernance", "infrastructure"],
    };
  }
  if (hotels > 3 || rooms > 150 || staff > 50) {
    return {
      tier: "SCALE",
      limits: { hotels: 50, rooms: 5000, staff: 2000 },
      modules: ["operations", "reservations", "revenue", "staff", "distribution", "guestExperience", "analytics", "automation"],
    };
  }
  if (hotels > 1 || rooms > 25 || staff > 10) {
    return {
      tier: "GROWTH",
      limits: { hotels: 3, rooms: 150, staff: 50 },
      modules: ["operations", "reservations", "revenue", "staff", "distribution", "guestExperience", "analytics"],
    };
  }
  return {
    tier: "STARTER",
    limits: { hotels: 1, rooms: 25, staff: 10 },
    modules: ["operations", "reservations", "guestExperience"],
  };
}

export function FirstLoginOnboarding({ identity, onComplete }: { identity: string; onComplete: (profile: AccessProfile) => void }) {
  const [propertyName, setPropertyName] = useState("");
  const [hotelCount, setHotelCount] = useState(1);
  const [roomCount, setRoomCount] = useState(1);
  const [staffCount, setStaffCount] = useState(1);
  const [requirements, setRequirements] = useState<string[]>(["operations", "reservations"]);
  const recommendation = useMemo(() => getRecommendation(hotelCount, roomCount, staffCount), [hotelCount, roomCount, staffCount]);

  function toggleRequirement(value: string) {
    setRequirements((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  function complete() {
    const profile: AccessProfile = {
      completed: true,
      propertyName: propertyName.trim() || "My Hotel",
      hotelCount,
      roomCount,
      staffCount,
      requirements,
      tier: recommendation.tier,
      limits: recommendation.limits,
      enabledModules: Array.from(new Set([...recommendation.modules, ...requirements])),
      completedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(getAccessProfileKey(identity), JSON.stringify(profile));
    onComplete(profile);
  }

  const numberField = (label: string, value: number, setValue: (value: number) => void, icon: typeof Building2, max = 100000) => {
    const Icon = icon;
    return (
      <div>
        <Label className="text-xs">{label}</Label>
        <div className="relative mt-1">
          <Icon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input type="number" min={1} max={max} value={value} onChange={(event) => setValue(Math.min(max, Math.max(1, Number(event.target.value) || 1)))} className="pl-9" />
        </div>
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="h-5 w-5" /></div>
            <CardTitle>Let’s configure your hotel workspace</CardTitle>
            <CardDescription>This is required once before workspace access is opened. Your answers set the initial hotels, rooms, staff and feature limits.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div><Label className="text-xs">Primary hotel or group name</Label><Input className="mt-1" value={propertyName} onChange={(event) => setPropertyName(event.target.value)} placeholder="e.g. The Palm House" /></div>
            <div className="grid gap-4 sm:grid-cols-3">
              {numberField("Hotels / properties", hotelCount, setHotelCount, Building2)}
              {numberField("Rooms / keys", roomCount, setRoomCount, BedDouble)}
              {numberField("Staff members", staffCount, setStaffCount, Users)}
            </div>
            <div>
              <Label className="text-xs">What do you need first?</Label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {REQUIREMENTS.map(([value, label]) => {
                  const selected = requirements.includes(value);
                  return <button key={value} type="button" onClick={() => toggleRequirement(value)} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${selected ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}><span className={`grid h-4 w-4 place-items-center rounded border ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{selected && <Check className="h-3 w-3" />}</span>{label}</button>;
                })}
              </div>
            </div>
            <Button className="w-full" onClick={complete} disabled={!propertyName.trim() || requirements.length === 0}>Open my workspace <ChevronRight className="ml-2 h-4 w-4" /></Button>
          </CardContent>
        </Card>

        <Card className="h-fit bg-muted/30">
          <CardHeader><CardDescription>Recommended access envelope</CardDescription><CardTitle className="text-2xl">{recommendation.tier}</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-2 text-center"><div className="rounded-lg bg-background p-3"><div className="font-semibold">{recommendation.limits.hotels}</div><div className="text-[10px] text-muted-foreground">hotels</div></div><div className="rounded-lg bg-background p-3"><div className="font-semibold">{recommendation.limits.rooms}</div><div className="text-[10px] text-muted-foreground">rooms</div></div><div className="rounded-lg bg-background p-3"><div className="font-semibold">{recommendation.limits.staff}</div><div className="text-[10px] text-muted-foreground">staff</div></div></div>
            <p className="text-xs leading-relaxed text-muted-foreground">The workspace starts with this usage envelope. You can request a larger limit later; features outside the selected profile remain gated until enabled.</p>
            <div className="space-y-2">{recommendation.modules.map((module) => <div key={module} className="flex items-center gap-2 text-xs"><Check className="h-3.5 w-3.5 text-emerald-600" />{module.replace(/([A-Z])/g, " $1")}</div>)}</div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
