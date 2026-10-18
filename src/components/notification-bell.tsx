import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listNotifications, markNotificationRead } from "@/lib/notifications.functions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Bell, Check } from "lucide-react";

export function NotificationBell() {
  const list = useServerFn(listNotifications);
  const mark = useServerFn(markNotificationRead);
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => list(),
    refetchInterval: 60_000,
  });
  const markMut = useMutation({
    mutationFn: (p: { id?: string; all?: boolean }) => mark({ data: p }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const unread = (data ?? []).filter((n: any) => !n.read_at).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 h-4 min-w-4 rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground grid place-items-center">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b p-3">
          <div className="font-medium">Notifications</div>
          {unread > 0 && (
            <Button variant="ghost" size="sm" onClick={() => markMut.mutate({ all: true })}>
              <Check className="mr-1 h-3 w-3" /> Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {(data ?? []).length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">
              You're all caught up.
            </div>
          )}
          {(data ?? []).map((n: any) => (
            <button
              key={n.id}
              onClick={() => !n.read_at && markMut.mutate({ id: n.id })}
              className={`w-full text-left border-b p-3 text-sm hover:bg-muted/50 ${!n.read_at ? "bg-accent/10" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-medium">{n.title}</div>
                {!n.read_at && <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />}
              </div>
              {n.body && <div className="mt-0.5 text-xs text-muted-foreground">{n.body}</div>}
              <div className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                {new Date(n.created_at).toLocaleString("en-IN")}
              </div>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
