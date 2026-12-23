import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  completeGuestCheckoutRequestFn,
  listGuestInboxFn,
  sendStaffMessageFn,
  toggleConversationTakeoverFn,
  updateServiceRequestStatusFn,
} from "@/lib/guest-inbox.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bot, CheckCircle2, ClipboardList, LogOut, MessageSquare, QrCode, Send, Star, UserCheck } from "lucide-react";

export const Route = createFileRoute("/_authenticated/concierge/inbox")({
  component: ConciergeInboxPage,
});

function ConciergeInboxPage() {
  const qc = useQueryClient();
  const loadInbox = useServerFn(listGuestInboxFn);
  const sendReply = useServerFn(sendStaffMessageFn);
  const takeover = useServerFn(toggleConversationTakeoverFn);
  const updateReq = useServerFn(updateServiceRequestStatusFn);
  const completeCheckout = useServerFn(completeGuestCheckoutRequestFn);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["guest-concierge-inbox"],
    queryFn: () => loadInbox(),
    refetchInterval: 6000,
  });

  const conversations = useMemo(() => (data?.conversations ?? []) as any[], [data?.conversations]);
  const requests = (data?.requests ?? []) as any[];
  const checkouts = (data?.checkouts ?? []) as any[];
  const reviews = (data?.reviews ?? []) as any[];
  const metrics = data?.metrics;

  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);

  useEffect(() => {
    if (!selectedConvId && conversations.length > 0) {
      setSelectedConvId(conversations[0].id);
    }
  }, [conversations, selectedConvId]);

  const activeConv = conversations.find((c) => c.id === selectedConvId) ?? null;

  const replyMut = useMutation({
    mutationFn: () =>
      sendReply({
        data: {
          conversationId: activeConv.id,
          content: replyText.trim(),
          isInternalNote,
        },
      }),
    onSuccess: () => {
      setReplyText("");
      qc.invalidateQueries({ queryKey: ["guest-concierge-inbox"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const takeoverMut = useMutation({
    mutationFn: (d: { conversationId: string; humanTakeover: boolean }) => takeover({ data: d }),
    onSuccess: () => {
      toast.success("Conversation control updated");
      qc.invalidateQueries({ queryKey: ["guest-concierge-inbox"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const reqMut = useMutation({
    mutationFn: (d: { requestId: string; status: any }) => updateReq({ data: d }),
    onSuccess: () => {
      toast.success("Service request updated");
      qc.invalidateQueries({ queryKey: ["guest-concierge-inbox"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const checkoutMut = useMutation({
    mutationFn: (checkoutRequestId: string) => completeCheckout({ data: { checkoutRequestId } }),
    onSuccess: () => {
      toast.success("Guest checked out and room marked for cleaning");
      qc.invalidateQueries({ queryKey: ["guest-concierge-inbox"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guest Concierge Inbox & Service Ops"
        description="Live room QR chat with AI Concierge human takeover, auto-routed department requests, checkouts, and guest reviews."
      />

      {isError && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-4 text-sm text-destructive">
            {error instanceof Error ? error.message : "Failed to load Concierge Inbox data. Please refresh."}
          </CardContent>
        </Card>
      )}

      {/* Live Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-xs font-medium">Room QR Scans (24h)</CardTitle>
            <QrCode className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.scans24h ?? 0}</div>
            <p className="text-xs text-muted-foreground">{metrics?.verifiedScans ?? 0} verified stays total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-xs font-medium">Open Requests</CardTitle>
            <ClipboardList className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.openRequests ?? 0}</div>
            <p className="text-xs text-muted-foreground">Auto-routed to departments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-xs font-medium">QR Dining Revenue</CardTitle>
            <MessageSquare className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data?.property?.currency ?? "INR"} {((metrics?.totalRevenueCents ?? 0) / 100).toFixed(0)}
            </div>
            <p className="text-xs text-muted-foreground">{metrics?.totalOrders ?? 0} orders placed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-xs font-medium">Guest CSAT</CardTitle>
            <Star className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.avgRating ?? "—"}</div>
            <p className="text-xs text-muted-foreground">{reviews.length} stay review(s)</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="chat" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chat">Live Room Chat ({conversations.length})</TabsTrigger>
          <TabsTrigger value="requests">Service Requests ({requests.length})</TabsTrigger>
          <TabsTrigger value="checkouts">Digital Checkouts ({checkouts.length})</TabsTrigger>
          <TabsTrigger value="reviews">Guest Reviews ({reviews.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="chat">
          <div className="grid gap-4 md:grid-cols-[300px_minmax(0,1fr)]">
            <Card className="h-[540px] overflow-y-auto">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Active Room Threads</CardTitle></CardHeader>
              <CardContent className="space-y-2 p-2">
                {isLoading ? (
                  <p className="p-3 text-xs text-muted-foreground">Loading threads…</p>
                ) : conversations.length === 0 ? (
                  <p className="p-3 text-xs text-muted-foreground">No guest QR conversations yet.</p>
                ) : (
                  conversations.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedConvId(c.id)}
                      className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                        selectedConvId === c.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>Room {c.room_number} · {c.guest_name}</span>
                        {c.unread_staff_count > 0 && <Badge>{c.unread_staff_count}</Badge>}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Badge variant="outline" className="text-[10px]">
                          {c.human_takeover ? "Human Staff" : "AI Concierge"}
                        </Badge>
                        <span>{c.preferred_language?.toUpperCase()}</span>
                        <span>· {c.assigned_department}</span>
                      </div>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="flex h-[540px] flex-col">
              {!activeConv ? (
                <CardContent className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
                  Select a room conversation to inspect or take over.
                </CardContent>
              ) : (
                <>
                  <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
                    <div>
                      <CardTitle className="text-sm">Room {activeConv.room_number} — {activeConv.guest_name}</CardTitle>
                      <CardDescription className="text-xs">
                        Dept: {activeConv.assigned_department} · Lang: {activeConv.preferred_language}
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      variant={activeConv.human_takeover ? "outline" : "default"}
                      onClick={() => takeoverMut.mutate({ conversationId: activeConv.id, humanTakeover: !activeConv.human_takeover })}
                    >
                      {activeConv.human_takeover ? (
                        <><Bot className="mr-1.5 h-3.5 w-3.5" /> Resume AI</>
                      ) : (
                        <><UserCheck className="mr-1.5 h-3.5 w-3.5" /> Take Over from AI</>
                      )}
                    </Button>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-2.5 overflow-y-auto p-4">
                    {activeConv.messages.map((m: any) => (
                      <div
                        key={m.id}
                        className={`max-w-[80%] rounded-xl p-3 text-xs ${
                          m.is_internal_note
                            ? "mx-auto border border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-200"
                            : m.sender_type === "GUEST"
                              ? "mr-auto bg-muted"
                              : m.sender_type === "SYSTEM"
                                ? "mx-auto bg-muted/40 text-center text-muted-foreground"
                                : "ml-auto bg-primary text-primary-foreground"
                        }`}
                      >
                        <div className="mb-1 text-[10px] opacity-75">
                          {m.is_internal_note ? "Internal Staff Note (Hidden from Guest)" : `${m.sender_name || m.sender_type}`} ·{" "}
                          {new Date(m.created_at).toLocaleTimeString()}
                        </div>
                        <p className="whitespace-pre-wrap">{m.content}</p>
                        {m.translated_content && m.translated_content !== m.content && (
                          <p className="mt-1 border-t border-current/15 pt-1 text-[11px] opacity-80">
                            EN: {m.translated_content}
                          </p>
                        )}
                      </div>
                    ))}
                  </CardContent>

                  <div className="border-t p-3 space-y-2">
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Switch checked={isInternalNote} onCheckedChange={setIsInternalNote} />
                      <span>Internal staff note only (never shown to guest)</span>
                    </label>
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (replyText.trim()) replyMut.mutate();
                      }}
                    >
                      <Input
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={isInternalNote ? "Write an internal staff note…" : "Reply directly to the guest…"}
                      />
                      <Button type="submit" disabled={!replyText.trim() || replyMut.isPending}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </form>
                  </div>
                </>
              )}
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="requests" className="space-y-2">
          {requests.map((r) => (
            <Card key={r.id}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>Room {r.room_number}</Badge>
                    <span className="font-semibold text-sm">{r.title}</span>
                    <Badge variant="outline">{r.department}</Badge>
                    <Badge variant={r.priority === "URGENT" || r.priority === "HIGH" ? "destructive" : "secondary"}>
                      {r.priority}
                    </Badge>
                    <Badge variant="outline">{r.status}</Badge>
                  </div>
                  {r.description && <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    SLA Due: {r.sla_due_at ? new Date(r.sla_due_at).toLocaleTimeString() : "—"}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {r.status === "OPEN" && (
                    <Button size="sm" variant="outline" onClick={() => reqMut.mutate({ requestId: r.id, status: "IN_PROGRESS" })}>
                      Start
                    </Button>
                  )}
                  {r.status !== "RESOLVED" && r.status !== "CLOSED" && (
                    <Button size="sm" onClick={() => reqMut.mutate({ requestId: r.id, status: "RESOLVED" })}>
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Resolve
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {requests.length === 0 && (
            <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No custom guest requests yet.</CardContent></Card>
          )}
        </TabsContent>

        <TabsContent value="checkouts" className="space-y-2">
          {checkouts.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge>Room {c.room_number}</Badge>
                    <Badge variant="outline">{c.status}</Badge>
                    <span className="text-xs font-mono">
                      Balance: {data?.property?.currency ?? "INR"} {(Number(c.folio_balance_cents) / 100).toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Requested {new Date(c.requested_at).toLocaleString()}</p>
                </div>
                {c.status !== "COMPLETED" && (
                  <Button size="sm" disabled={checkoutMut.isPending} onClick={() => checkoutMut.mutate(c.id)}>
                    <LogOut className="mr-1.5 h-3.5 w-3.5" /> Complete Check-Out
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          {checkouts.length === 0 && (
            <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No express checkout requests yet.</CardContent></Card>
          )}
        </TabsContent>

        <TabsContent value="reviews" className="space-y-2">
          {reviews.map((rv) => (
            <Card key={rv.id}>
              <CardContent className="p-4 text-sm">
                <div className="flex items-center justify-between">
                  <div className="font-semibold">Room {rv.room_number ?? "—"} · {rv.overall_rating} / 5 ★</div>
                  <span className="text-xs text-muted-foreground">{new Date(rv.created_at).toLocaleDateString()}</span>
                </div>
                {rv.comment && <p className="mt-1 text-xs text-muted-foreground">{rv.comment}</p>}
              </CardContent>
            </Card>
          ))}
          {reviews.length === 0 && (
            <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No stay reviews submitted yet.</CardContent></Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
