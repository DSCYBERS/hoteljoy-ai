import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Building2, BedDouble, CalendarCheck, Users, CheckCircle2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { searchAvailability, createDirectBooking, type AvailabilityRow } from "@/lib/booking.functions";

export const Route = createFileRoute("/book")({
  head: () => ({
    meta: [
      { title: "Book a room direct — AI Hotel OS Hotel" },
      { name: "description", content: "Check live room availability and book direct for the best available nightly rate. Instant confirmation, no prepayment required." },
      { property: "og:title", content: "Book a room direct — AI Hotel OS Hotel" },
      { property: "og:description", content: "Live availability, best direct rate, instant confirmation. Pay at the hotel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingEngine,
});

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (o: number) => new Date(Date.now() + o * 86400000).toISOString().slice(0, 10);

function BookingEngine() {
  const search = useServerFn(searchAvailability);
  const book = useServerFn(createDirectBooking);

  const [check_in, setIn] = useState(day(1));
  const [check_out, setOut] = useState(day(2));
  const [guests, setGuests] = useState(2);
  const [rows, setRows] = useState<AvailabilityRow[] | null>(null);
  const [picked, setPicked] = useState<AvailabilityRow | null>(null);
  const [confirmed, setConfirmed] = useState<{ reference: string; total: number; nights: number } | null>(null);

  const [full_name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const searchMut = useMutation({
    mutationFn: () => search({ data: { check_in, check_out, guests } }),
    onSuccess: (d) => { setRows(d); setPicked(null); if (d.length === 0) toast.info("No room type fits that party size."); },
    onError: (e: any) => toast.error(e.message),
  });

  const bookMut = useMutation({
    mutationFn: () =>
      book({ data: { check_in, check_out, room_type_id: picked!.room_type_id, full_name, email, phone, notes, adults: guests, children: 0 } }),
    onSuccess: (d: any) => { setConfirmed({ reference: d.reference, total: Number(d.total), nights: Number(d.nights) }); setPicked(null); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-5 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><Building2 className="h-5 w-5" /></div>
          <span className="font-display text-lg font-semibold">AI Hotel OS · Direct booking</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="py-10">
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Book direct, pay at the hotel</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Live availability straight from our property management system — the same inventory our channel partners see, priced at the best direct rate.
          </p>
        </section>

        <section className="rounded-xl border bg-card p-4 shadow-sm">
          <form
            className="grid gap-3 sm:grid-cols-4"
            onSubmit={(e) => { e.preventDefault(); searchMut.mutate(); }}
          >
            <div><Label>Check-in</Label><Input type="date" min={day(0)} value={check_in} onChange={(e) => setIn(e.target.value)} required /></div>
            <div><Label>Check-out</Label><Input type="date" min={check_in} value={check_out} onChange={(e) => setOut(e.target.value)} required /></div>
            <div><Label>Guests</Label><Input type="number" min={1} max={10} value={guests} onChange={(e) => setGuests(Number(e.target.value))} /></div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={searchMut.isPending}>
                <Search className="mr-2 h-4 w-4" />{searchMut.isPending ? "Checking…" : "Check availability"}
              </Button>
            </div>
          </form>
        </section>

        {confirmed && (
          <section className="mt-6 rounded-xl border border-success/40 bg-success/10 p-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 text-success" />
              <div>
                <h2 className="font-display text-xl font-semibold">Booking confirmed</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Reference <span className="font-mono font-semibold text-foreground">{confirmed.reference}</span> ·{" "}
                  {confirmed.nights} night{confirmed.nights > 1 ? "s" : ""} · {inr(confirmed.total)} payable at the hotel.
                  A confirmation is now visible to our front desk.
                </p>
              </div>
            </div>
          </section>
        )}

        {rows && rows.length > 0 && (
          <section className="mt-6 grid gap-4">
            {rows.map((r) => {
              const soldOut = r.available < 1;
              return (
                <div key={r.room_type_id} className="grid gap-3 rounded-xl border bg-card p-5 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <BedDouble className="h-4 w-4 text-primary" />
                      <h3 className="font-display text-lg font-semibold">{r.name}</h3>
                      {soldOut ? <Badge variant="destructive">Sold out</Badge> : <Badge variant="secondary">{r.available} left</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{r.description ?? "Comfortable, serviced daily."}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Sleeps {r.capacity}</span>
                      <span className="inline-flex items-center gap-1"><CalendarCheck className="h-3.5 w-3.5" /> {r.nights} night{r.nights > 1 ? "s" : ""}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-semibold">{inr(Number(r.nightly_price))}</div>
                    <div className="text-xs text-muted-foreground">per night · {inr(Number(r.total))} total</div>
                    <Button className="mt-3 w-full sm:w-auto" disabled={soldOut} onClick={() => setPicked(r)}>
                      {soldOut ? "Unavailable" : picked?.room_type_id === r.room_type_id ? "Selected" : "Select"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {picked && (
          <section className="mt-6 rounded-xl border bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Guest details</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {picked.name} · {check_in} → {check_out} · {inr(Number(picked.total))} total. No card needed — settle at check-in.
            </p>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => { e.preventDefault(); bookMut.mutate(); }}
            >
              <div><Label>Full name</Label><Input value={full_name} onChange={(e) => setName(e.target.value)} required maxLength={120} /></div>
              <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} /></div>
              <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} /></div>
              <div className="sm:col-span-2"><Label>Requests (optional)</Label><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} /></div>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full sm:w-auto" disabled={bookMut.isPending}>
                  {bookMut.isPending ? "Confirming…" : `Confirm booking · ${inr(Number(picked.total))}`}
                </Button>
              </div>
            </form>
          </section>
        )}
      </main>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} AI Hotel OS · Direct rates guaranteed
      </footer>
    </div>
  );
}
