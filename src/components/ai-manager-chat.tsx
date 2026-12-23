import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getOrCreateConversation, loadConversationMessages, clearConversation } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Send, Trash2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function messageText(m: UIMessage): string {
  const parts = (m as any).parts as Array<{ type: string; text?: string }> | undefined;
  if (parts?.length) return parts.filter((p) => p.type === "text").map((p) => p.text ?? "").join("");
  return (m as any).content ?? "";
}

function dbRowToUIMessage(row: any): UIMessage {
  const content = row.content;
  if (content && typeof content === "object" && "parts" in content) return content as UIMessage;
  const text = typeof content === "string" ? content : JSON.stringify(content);
  return { id: row.id, role: row.role, parts: [{ type: "text", text }] } as UIMessage;
}

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={index}>{part.slice(2, -2)}</strong>
      : <span key={index}>{part}</span>,
  );
}

function AssistantMessage({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];

  const flushBullets = () => {
    if (!bullets.length) return;
    blocks.push(
      <ul key={`bullets-${blocks.length}`} className="my-2 list-disc space-y-1 pl-5">
        {bullets.map((bullet, index) => <li key={index}>{renderInline(bullet)}</li>)}
      </ul>,
    );
    bullets = [];
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const bullet = trimmed.match(/^(?:[-*]|\d+\.)\s+(.+)$/);
    if (bullet) { bullets.push(bullet[1]); return; }
    flushBullets();
    if (!trimmed) return;
    if (trimmed.startsWith("### ")) {
      blocks.push(<h4 key={`heading-${index}`} className="mt-3 font-semibold first:mt-0">{trimmed.slice(4)}</h4>);
    } else if (trimmed.startsWith("## ")) {
      blocks.push(<h3 key={`heading-${index}`} className="mt-3 font-semibold first:mt-0">{trimmed.slice(3)}</h3>);
    } else {
      blocks.push(<p key={`paragraph-${index}`} className="my-1.5">{renderInline(trimmed)}</p>);
    }
  });
  flushBullets();
  return <div className="[&>p:first-child]:mt-0 [&>p:last-child]:mb-0">{blocks}</div>;
}

export function AiManagerChat({ className, autoFocus = false }: { className?: string; autoFocus?: boolean }) {
  const getConv = useServerFn(getOrCreateConversation);
  const loadMsgs = useServerFn(loadConversationMessages);
  const clearConv = useServerFn(clearConversation);
  const qc = useQueryClient();

  const { data: conv } = useQuery({ queryKey: ["ai-conversation"], queryFn: () => getConv({ data: {} as any }) });
  const conversationId = conv?.id;

  const { data: history } = useQuery({
    queryKey: ["ai-messages", conversationId],
    queryFn: () => loadMsgs({ data: { conversationId: conversationId! } }),
    enabled: !!conversationId,
  });

  const initialMessages: UIMessage[] = (history ?? []).map(dbRowToUIMessage);

  const [transport] = useState(() =>
    new DefaultChatTransport({
      api: "/api/chat",
      fetch,
      prepareSendMessagesRequest: ({ messages, id }) => ({
        body: { messages, conversationId: id },
      }),
    }),
  );

  const { messages, sendMessage, status, setMessages } = useChat({
    id: conversationId,
    transport,
    onError: (err) => toast.error(err.message || "AI request failed"),
  });

  // Hydrate from DB once loaded
  const hydrated = useRef(false);
  useEffect(() => {
    if (!hydrated.current && initialMessages.length > 0 && messages.length === 0) {
      setMessages(initialMessages);
      hydrated.current = true;
    }
  }, [initialMessages, messages.length, setMessages]);

  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const busy = status === "submitted" || status === "streaming";

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy || !conversationId) return;
    setInput("");
    await sendMessage({ text });
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  const clearMut = useMutation({
    mutationFn: () => clearConv({ data: { conversationId: conversationId! } }),
    onSuccess: () => {
      setMessages([]);
      hydrated.current = true;
      qc.invalidateQueries({ queryKey: ["ai-messages", conversationId] });
      toast.success("Conversation cleared");
    },
  });

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="mx-auto max-w-md space-y-3 py-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-semibold">AI Hotel Manager</h3>
            <p className="text-sm text-muted-foreground">
              Ask about occupancy, revenue, staff assignments, complaint trends, or request a daily briefing.
            </p>
            <div className="mt-4 grid gap-2 text-left text-sm">
              {[
                "Summarize today's operations",
                "Predict tomorrow's occupancy",
                "Suggest a pricing move for this weekend",
                "Analyze the most recent complaints",
              ].map((s) => (
                <button key={s} onClick={() => setInput(s)}
                  className="rounded-lg border bg-card px-3 py-2 text-left hover:bg-accent hover:text-accent-foreground">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div className={cn(
              "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
              m.role === "user" && "whitespace-pre-wrap",
              m.role === "user"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground",
            )}>
              {m.role === "assistant" ? <AssistantMessage text={messageText(m)} /> : messageText(m)}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…
          </div>
        )}
      </div>
      <form onSubmit={submit} className="border-t bg-background p-3">
        <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
            }}
            placeholder="Ask the AI Manager…"
            rows={1}
            className="min-h-[42px] max-h-40 flex-1 resize-none"
            disabled={!conversationId}
          />
          <Button type="submit" size="icon" disabled={busy || !input.trim() || !conversationId}>
            <Send className="h-4 w-4" />
          </Button>
          {messages.length > 0 && (
            <Button type="button" size="icon" variant="ghost" onClick={() => clearMut.mutate()} title="Clear conversation">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
