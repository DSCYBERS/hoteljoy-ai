import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CLASSES: Record<string, string> = {
  owner: "bg-primary text-primary-foreground",
  manager: "bg-accent text-accent-foreground",
  receptionist: "bg-secondary text-secondary-foreground",
  staff: "bg-muted text-muted-foreground",
};

export function RoleBadge({ role }: { role: string }) {
  return (
    <Badge className={cn("capitalize", CLASSES[role] ?? "bg-muted text-muted-foreground")}>
      {role}
    </Badge>
  );
}
