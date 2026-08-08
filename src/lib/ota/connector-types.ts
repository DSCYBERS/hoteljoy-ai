// Dependency-free connector contract. Plugins import ONLY from this file, which
// is what keeps the plugin folder free of circular imports into the registry.

export type InboundBooking = {
  external_booking_id: string;
  external_status: "new" | "modified" | "cancelled";
  guest_name: string;
  guest_email?: string | null;
  guest_phone?: string | null;
  check_in: string;
  check_out: string;
  rooms_count?: number;
  adults?: number;
  children?: number;
  external_room_code?: string | null;
  gross_amount: number;
  currency?: string;
  raw?: Record<string, unknown>;
};

export type ConnectorContext = {
  connectionId: string;
  credentials: Record<string, string>;
  externalPropertyId: string | null;
  commissionPct: number;
  /** External booking ids already stored, used by simulators to modify/cancel. */
  knownBookingIds: string[];
};

export type InventoryPush = {
  external_room_code: string;
  for_date: string;
  available: number;
  stop_sell: boolean;
  closed_to_arrival: boolean;
};

export type RatePush = {
  external_room_code: string;
  external_rate_plan_code: string;
  for_date: string;
  price: number;
  min_stay?: number | null;
  max_stay?: number | null;
};

/** What the channel currently displays to travellers — used by the parity monitor. */
export type PublicRate = {
  external_room_code: string;
  for_date: string;
  price: number;
};

export type ExternalRef = { code: string; name: string };

export interface OtaConnector {
  slug: string;
  validate(ctx: ConnectorContext): Promise<{ ok: boolean; message: string }>;
  fetchProperties(ctx: ConnectorContext): Promise<ExternalRef[]>;
  fetchRooms(ctx: ConnectorContext): Promise<ExternalRef[]>;
  fetchRatePlans(ctx: ConnectorContext): Promise<ExternalRef[]>;
  pullReservations(ctx: ConnectorContext): Promise<InboundBooking[]>;
  pushInventory(ctx: ConnectorContext, items: InventoryPush[]): Promise<{ accepted: number }>;
  pushRates(ctx: ConnectorContext, items: RatePush[]): Promise<{ accepted: number }>;
  /**
   * Optional: what the channel currently displays. Receives the rates we
   * published so simulators/partners can answer per room-code + date.
   */
  fetchPublicRates?(ctx: ConnectorContext, published: RatePush[]): Promise<PublicRate[]>;
}

export class ConnectorError extends Error {
  code: string;
  retryable: boolean;
  constructor(code: string, message: string, retryable = true) {
    super(message);
    this.code = code;
    this.retryable = retryable;
  }
}
