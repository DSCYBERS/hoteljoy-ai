import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiManagerChat } from "./ai-manager-chat";
import { cn } from "@/lib/utils";

export function AiChatFloating() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 h-14 w-14 rounded-full shadow-lg"
        aria-label="Open AI Manager"
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
      </Button>
      <div
        className={cn(
          "fixed bottom-24 right-5 z-40 w-[min(420px,calc(100vw-2.5rem))] rounded-2xl border bg-card shadow-2xl transition-all",
          open ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-4",
        )}
        style={{ height: "min(600px, calc(100vh - 8rem))" }}
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-semibold">AI Manager</div>
              <div className="text-[11px] text-muted-foreground">Ask anything about your hotel</div>
            </div>
          </div>
        </div>
        <div className="h-[calc(100%-57px)]">
          <AiManagerChat autoFocus={open} />
        </div>
      </div>
    </>
  );
}
