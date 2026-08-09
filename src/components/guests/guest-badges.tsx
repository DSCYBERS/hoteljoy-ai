import { Badge } from "@/components/ui/badge";
import { Crown, Ban, Building2 } from "lucide-react";

export const TIER_LABEL: Record<string, string> = {
  standard: "Standard",
  silver: "Silver",
  gold: "Gold",
  platinum: "Platinum",
};

export function LoyaltyBadge({ tier }: { tier?: string | null }) {
  const t = tier ?? "standard";
  if (t === "standard") return <span className="text-xs text-muted-foreground">Standard</span>;
  return (
    <Badge variant="secondary" className="text-xs">
      {TIER_LABEL[t] ?? t}
    </Badge>
  );
}

export function GuestFlags({
  vip,
  blacklisted,
  corporate,
}: {
  vip?: boolean | null;
  blacklisted?: boolean | null;
  corporate?: boolean;
}) {
  if (!vip && !blacklisted && !corporate) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {vip && (
        <Badge className="gap-1 text-xs">
          <Crown className="h-3 w-3" /> VIP
        </Badge>
      )}
      {blacklisted && (
        <Badge variant="destructive" className="gap-1 text-xs">
          <Ban className="h-3 w-3" /> Blacklisted
        </Badge>
      )}
      {corporate && (
        <Badge variant="outline" className="gap-1 text-xs">
          <Building2 className="h-3 w-3" /> Corporate
        </Badge>
      )}
    </span>
  );
}
