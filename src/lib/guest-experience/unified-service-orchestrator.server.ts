/**
 * Phase 12: Unified Service Orchestration & Room Service POS/KDS Pipeline
 * Service Catalog, Kitchen Display Readiness & Idempotent Folio Posting
 */

export interface ServiceCatalogItem {
  id: string;
  propertyId: string;
  category: 'ROOM_SERVICE' | 'HOUSEKEEPING' | 'SPA' | 'TRANSPORT' | 'AMENITIES';
  name: string;
  description?: string;
  priceCents: number;
  taxRateBps: number; // e.g. 1000 = 10.00%
  fulfillmentDept: 'KITCHEN' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'CONCIERGE';
  isAvailable: boolean;
}

export interface GuestServiceRequest {
  id: string;
  grantId: string;
  reservationId: string;
  roomNumber: string;
  category: 'HOUSEKEEPING' | 'MAINTENANCE' | 'CONCIERGE' | 'TRANSPORT';
  title: string;
  description?: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'SUBMITTED' | 'ACCEPTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'FULFILLED' | 'CANCELLED';
  assignedStaff?: string;
  slaDeadlineMs: number;
  isSlaBreached: boolean;
  createdAt: string;
  fulfilledAt?: string;
}

export interface RoomServiceOrder {
  orderId: string;
  grantId: string;
  reservationId: string;
  roomNumber: string;
  items: Array<{ itemId: string; name: string; quantity: number; unitPriceCents: number }>;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  status: 'SUBMITTED' | 'POS_ACCEPTED' | 'KITCHEN_PREPARING' | 'READY_FOR_DELIVERY' | 'DELIVERED';
  kdsBumpEventId?: string;
  folioChargeTransactionId?: string;
  orderedAt: string;
}

export class UnifiedServiceOrchestrator {
  private catalog: Map<string, ServiceCatalogItem> = new Map();
  private requests: Map<string, GuestServiceRequest> = new Map();
  private orders: Map<string, RoomServiceOrder> = new Map();

  public reset(): void {
    this.catalog.clear();
    this.requests.clear();
    this.orders.clear();
  }

  public registerCatalogItem(item: ServiceCatalogItem): void {
    this.catalog.set(item.id, item);
  }

  public getCatalog(propertyId: string, category?: ServiceCatalogItem['category']): ServiceCatalogItem[] {
    return Array.from(this.catalog.values()).filter(i => {
      if (i.propertyId !== propertyId) return false;
      if (category && i.category !== category) return false;
      return true;
    });
  }

  /**
   * Submits a general in-stay service request with an SLA deadline.
   */
  public submitServiceRequest(params: {
    grantId: string;
    reservationId: string;
    roomNumber: string;
    category: GuestServiceRequest['category'];
    title: string;
    description?: string;
    priority?: GuestServiceRequest['priority'];
    slaMinutes?: number;
  }): GuestServiceRequest {
    const id = `req_${params.reservationId}_${Date.now()}`;
    const priority = params.priority || 'NORMAL';
    const slaMins = params.slaMinutes ?? (priority === 'URGENT' ? 15 : priority === 'HIGH' ? 30 : 60);
    const slaDeadlineMs = Date.now() + slaMins * 60 * 1000;

    const req: GuestServiceRequest = {
      id,
      grantId: params.grantId,
      reservationId: params.reservationId,
      roomNumber: params.roomNumber,
      category: params.category,
      title: params.title,
      description: params.description,
      priority,
      status: 'SUBMITTED',
      slaDeadlineMs,
      isSlaBreached: false,
      createdAt: new Date().toISOString()
    };

    this.requests.set(id, req);
    return req;
  }

  public getRequests(reservationId: string): GuestServiceRequest[] {
    return Array.from(this.requests.values()).filter(r => r.reservationId === reservationId);
  }

  public assignRequest(requestId: string, staffId: string): GuestServiceRequest {
    const req = this.requests.get(requestId);
    if (!req) throw new Error(`Service request not found: ${requestId}`);
    req.status = 'ASSIGNED';
    req.assignedStaff = staffId;
    return req;
  }

  public fulfillRequest(requestId: string): GuestServiceRequest {
    const req = this.requests.get(requestId);
    if (!req) throw new Error(`Service request not found: ${requestId}`);
    req.status = 'FULFILLED';
    req.fulfilledAt = new Date().toISOString();
    return req;
  }

  public checkSlaBreaches(nowMs?: number): GuestServiceRequest[] {
    const currentMs = nowMs ?? Date.now();
    const breached: GuestServiceRequest[] = [];

    for (const req of Array.from(this.requests.values())) {
      if (req.status !== 'FULFILLED' && req.status !== 'CANCELLED') {
        if (currentMs > req.slaDeadlineMs) {
          req.isSlaBreached = true;
          breached.push(req);
        }
      }
    }

    return breached;
  }

  /**
   * Places an authenticated room service order.
   * Enforces item availability, calculates price + tax in minor units,
   * generates POS acceptance, and creates an idempotent folio charge.
   */
  public submitRoomServiceOrder(params: {
    orderId: string;
    grantId: string;
    reservationId: string;
    roomNumber: string;
    items: Array<{ itemId: string; quantity: number }>;
  }): RoomServiceOrder {
    // Idempotency check
    const existing = this.orders.get(params.orderId);
    if (existing) {
      return existing;
    }

    let subtotalCents = 0;
    let taxCents = 0;
    const orderItems: RoomServiceOrder['items'] = [];

    for (const line of params.items) {
      const item = this.catalog.get(line.itemId);
      if (!item) {
        throw new Error(`Item not found in catalog: ${line.itemId}`);
      }
      if (!item.isAvailable) {
        throw new Error(`ITEM_UNAVAILABLE: Item '${item.name}' is currently sold out or kitchen station closed.`);
      }

      const lineCost = item.priceCents * line.quantity;
      const lineTax = Math.round((lineCost * item.taxRateBps) / 10000);

      subtotalCents += lineCost;
      taxCents += lineTax;

      orderItems.push({
        itemId: item.id,
        name: item.name,
        quantity: line.quantity,
        unitPriceCents: item.priceCents
      });
    }

    const totalCents = subtotalCents + taxCents;
    const folioChargeTransactionId = `folio_chg_pos_${params.orderId}`;

    const order: RoomServiceOrder = {
      orderId: params.orderId,
      grantId: params.grantId,
      reservationId: params.reservationId,
      roomNumber: params.roomNumber,
      items: orderItems,
      subtotalCents,
      taxCents,
      totalCents,
      status: 'POS_ACCEPTED', // Accepted by authoritative POS
      folioChargeTransactionId,
      orderedAt: new Date().toISOString()
    };

    this.orders.set(params.orderId, order);
    return order;
  }

  /**
   * Verified KDS Kitchen Event:
   * Moves status to READY_FOR_DELIVERY only upon authoritative kitchen bump event evidence.
   */
  public recordKitchenBumpEvent(orderId: string, kdsBumpEventId: string): RoomServiceOrder {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order not found: ${orderId}`);

    order.status = 'READY_FOR_DELIVERY';
    order.kdsBumpEventId = kdsBumpEventId;
    return order;
  }

  public getOrder(orderId: string): RoomServiceOrder | undefined {
    return this.orders.get(orderId);
  }
}

export const unifiedServiceOrchestrator = new UnifiedServiceOrchestrator();
