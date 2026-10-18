import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { staffAvailability, createDeskBooking } from "@/lib/booking.functions";
import { listGuests } from "@/lib/hotel.functions";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (o: number) => new Date(Date.now() + o * 86400000).toISOString().slice(0, 10);

/** Availability-driven booking desk: live inventory, engine price, channel-safe hold. */
export function DeskBookingDialog() {
  const qc = useQueryClient();
  const avail = useServerFn(staffAvailability);
  const guestsFn = useServerFn(listGuests);
  const create = useServerFn(createDeskBooking);

  const [open, setOpen] = useState(false);
  const [check_in, setIn] = useState(day(0));
  const [check_out, setOut] = useState(day(1));
  const [pax, setPax] = useState(2);
  const [roomTypeId, setRoomType] = useState<string | undefined>();
  const [roomId, setRoomId] = useState<string | undefined>();
  const [guestId, setGuestId] = useState<string | undefined>();
  const [total, setTotal] = useState("0");
  const [source, setSource] = useState<"front_desk" | "walk_in" | "phone">("front_desk");
  const [notes, setNotes] = useState("");

  const { data: guests } = useQuery({
    queryKey: ["guests"],
    queryFn: () => guestsFn(),
    enabled: open,
  });
  const search = useMutation({
    mutationFn: () => avail({ data: { check_in, check_out, guests: pax } }),
    onError: (e: any) => toast.error(e.message),
  });
  const book = useMutation({
    mutationFn: () =>
      create({
        data: {
          guest_id: guestId!,
          room_type_id: roomTypeId!,
          room_id: roomId ?? null,
          check_in,
          check_out,
          total: Number(total),
          adults: pax,
          children: 0,
          notes,
          source,
        },
      }),
    onSuccess: () => {
      toast.success("Booking confirmed — inventory pushed to connected channels");
      setOpen(false);
      setRoomTypeId();
      qc.invalidateQueries({ queryKey: ["reservations"] });
    },
    onError: (e: any) => toast.error(e.message),
  });
  function setRoomTypeId(id?: string) {
    setRoomType(id);
    setRoomId(undefined);
  }

  const types = search.data?.types ?? [];
  const picked = types.find((t) => t.room_type_id === roomTypeId);
  const rooms = (search.data?.freeRooms ?? []).filter(
    (r) => !roomTypeId || r.room_type_id === roomTypeId,
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <CalendarSearch className="mr-2 h-4 w-4" /> Booking desk
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Booking desk · live availability</DialogTitle>
        </DialogHeader>

        <form
          className="grid gap-3 sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            search.mutate();
          }}
        >
          <div>
            <Label className="text-xs">Check-in</Label>
            <Input type="date" value={check_in} onChange={(e) => setIn(e.target.value)} required />
          </div>
          <div>
            <Label className="text-xs">Check-out</Label>
            <Input
              type="date"
              min={check_in}
              value={check_out}
              onChange={(e) => setOut(e.target.value)}
              required
            />
          </div>
          <div>
            <Label className="text-xs">Guests</Label>
            <Input
              type="number"
              min={1}
              max={10}
              value={pax}
              onChange={(e) => setPax(Number(e.target.value))}
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" className="w-full" disabled={search.isPending}>
              {search.isPending ? "Checking…" : "Check"}
            </Button>
          </div>
        </form>

        {types.length > 0 && (
          <div className="mt-2 grid gap-2">
            {types.map((t) => (
              <button
                key={t.room_type_id}
                type="button"
                onClick={() => {
                  setRoomTypeId(t.room_type_id);
                  setTotal(String(Math.round(Number(t.total))));
                }}
                className={`flex items-center justify-between rounded-lg border p-3 text-left ${roomTypeId === t.room_type_id ? "border-primary bg-primary/5" : ""}`}
                disabled={t.available < 1}
              >
                <div>
                  <div className="font-medium">{t.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {inr(Number(t.nightly_price))} / night · {t.nights} night(s)
                  </div>
                </div>
                <div className="text-right">
                  {t.available < 1 ? (
                    <Badge variant="destructive">Sold out</Badge>
                  ) : (
                    <Badge variant="secondary">{t.available} free</Badge>
                  )}
                  <div className="mt-1 text-sm font-semibold">{inr(Number(t.total))}</div>
                </div>
              </button>
            ))}
          </div>
        )}
        {search.isSuccess && types.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nothing fits that party size for those dates.
          </p>
        )}

        {picked && (
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!guestId) return toast.error("Pick a guest");
              book.mutate();
            }}
          >
            <div>
              <Label className="text-xs">Guest</Label>
              <Select value={guestId} onValueChange={setGuestId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select guest" />
                </SelectTrigger>
                <SelectContent>
                  {(guests ?? []).map((g: any) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Assign room (optional)</Label>
              <Select value={roomId} onValueChange={setRoomId}>
                <SelectTrigger>
                  <SelectValue placeholder="Leave unassigned" />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      #{r.number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Total (₹)</Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Source</Label>
              <Select value={source} onValueChange={(v) => setSource(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="front_desk">Front desk</SelectItem>
                  <SelectItem value="walk_in">Walk-in</SelectItem>
                  <SelectItem value="phone">Phone</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Notes</Label>
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="submit" disabled={book.isPending}>
                {book.isPending ? "Confirming…" : `Confirm · ${inr(Number(total))}`}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
