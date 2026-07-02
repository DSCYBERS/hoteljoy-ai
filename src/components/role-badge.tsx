import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { roleLabel } from "@/lib/roles";

const CLASSES: Record<string, string> = {
  super_admin: "bg-primary text-primary-foreground",
  hotel_owner: "bg-primary/80 text-primary-foreground",
  general_manager: "bg-accent text-accent-foreground",
  receptionist: "bg-secondary text-secondary-foreground",
  accountant: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100",
  housekeeping: "bg-muted text-muted-foreground",
  restaurant_staff: "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  maintenance: "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100",
};

export function RoleBadge({ role }: { role: string }) {
  return (
    <Badge className={cn(CLASSES[role] ?? "bg-muted text-muted-foreground")}>
      {roleLabel(role)}
    </Badge>
  );
}
