import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowUpRight, BedDouble, CalendarCheck, Users, CheckCircle2, Search } from "lucide-react";
import { HospitalityBrand } from "@/components/hospitality-brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { TurnstileWidget } from "@/components/turnstile-widget";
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
    <div className="hospitality-surface hotel-booking-page">
      <header className="hotel-public-bar">
        <HospitalityBrand />
        <Link to="/auth" className="hotel-bar-link">Staff sign in <ArrowUpRight size={15} /></Link>
      </header>
      <main>
        <section className="hotel-stay-hero hotel-resort-scene">
          <div className="hotel-stay-heading">
            <p className="hotel-kicker">Direct reservations</p>
            <h1>Your next <em>stay.</em></h1>
            <p>Choose your dates, find a room, and pay at the hotel.</p>
          </div>
        </section>
        <div className="hotel-booking-content">
        <section className="hotel-search-panel hotel-form-fields" aria-label="Search available rooms">
          <form
            className="grid gap-3 sm:grid-cols-4"
            onSubmit={(e) => { e.preventDefault(); searchMut.mutate(); }}
          >
            <div><Label htmlFor="arrival">Check-in</Label><Input id="arrival" type="date" min={day(0)} value={check_in} onChange={(e) => setIn(e.target.value)} required /></div>
            <div><Label htmlFor="departure">Check-out</Label><Input id="departure" type="date" min={check_in} value={check_out} onChange={(e) => setOut(e.target.value)} required /></div>
            <div><Label htmlFor="party-size">Guests</Label><Input id="party-size" type="number" min={1} max={10} value={guests} onChange={(e) => setGuests(Number(e.target.value))} /></div>
            <div className="flex items-end">
              <Button type="submit" className="h-11 w-full" disabled={searchMut.isPending}>
                <Search className="mr-2 h-4 w-4" />{searchMut.isPending ? "Checking…" : "Check availability"}
              </Button>
            </div>
          </form>
        </section>

        {confirmed && (
          <section role="status" className="hotel-appear mt-6 rounded-xl border border-success/40 bg-success/10 p-6">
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
          <section className="hotel-appear mt-8 grid gap-4" aria-label="Room availability">
            <h2 className="hotel-editorial-title">Rooms for your stay</h2>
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
          <section className="hotel-form-fields hotel-appear mt-6 rounded-xl border bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Guest details</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {picked.name} · {check_in} → {check_out} · {inr(Number(picked.total))} total. No card needed — settle at check-in.
            </p>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => { e.preventDefault(); bookMut.mutate(); }}
            >
              <div><Label htmlFor="booking-name">Full name</Label><Input id="booking-name" autoComplete="name" value={full_name} onChange={(e) => setName(e.target.value)} required maxLength={120} /></div>
              <div><Label htmlFor="booking-email">Email</Label><Input id="booking-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} /></div>
              <div><Label htmlFor="booking-phone">Phone</Label><Input id="booking-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} /></div>
              <div className="sm:col-span-2"><Label htmlFor="booking-notes">Requests (optional)</Label><Textarea id="booking-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} /></div>
              <div className="sm:col-span-2">
                <TurnstileWidget onVerify={() => {}} className="my-1" />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full sm:w-auto" disabled={bookMut.isPending}>
                  {bookMut.isPending ? "Confirming…" : `Confirm booking · ${inr(Number(picked.total))}`}
                </Button>
              </div>
            </form>
          </section>
        )}
        </div>
      </main>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} AI Hotel OS · Direct reservations
      </footer>
    </div>
  );
}
