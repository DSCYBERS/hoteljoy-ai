import { Layers3 } from "lucide-react";

/** Shared architectural mark for the public and staff entrances. */
export function HotelMark({ className }: { className?: string }) {
  return <Layers3 size={31} strokeWidth={1.45} className={className} aria-hidden="true" />;
}
