/**
 * Restaurant POS & F&B Operations Service (Phase 4)
 * Handles multi-outlet menus, table/counter ordering, KOT generation, bill splitting, and idempotency.
 */

export interface PosMenuItem {
  id: string;
  categoryId: string;
  name: string;
  basePriceCents: number;
  kitchenStation: 'HOT_LINE' | 'PANTRY_COLD' | 'BAKERY' | 'BAR' | 'ROOM_SERVICE_PACK';
  isAvailable: boolean;
  hsnCode: string;
}

export interface PosOrderLineItem {
  id: string;
  itemId: string;
  itemName: string;
  quantity: number;
  unitPriceCents: number;
  modifiers?: Array<{ name: string; extraPriceCents: number }>;
  lineTotalCents: number;
  kitchenStation: PosMenuItem['kitchenStation'];
  kotStatus: 'PENDING' | 'SENT' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
  specialInstructions?: string;
}

export interface PosOrder {
  id: string;
  orderNumber: string;
  propertyId: string;
  outletId: string;
  outletName: string;
  tableId?: string;
  tableNumber?: string;
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'ROOM_SERVICE' | 'COUNTER';
  reservationId?: string;
  roomNumber?: string;
  orderStatus: 'CREATED' | 'CONFIRMED' | 'SENT_TO_KITCHEN' | 'PREPARING' | 'READY' | 'SERVED' | 'CLOSED' | 'CANCELLED';
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'ROOM_CHARGED' | 'REFUNDED' | 'VOID';
  lines: PosOrderLineItem[];
  subtotalCents: number;
  taxCents: number; // e.g. 5% GST on F&B
  serviceChargeCents: number;
  totalCents: number;
  idempotencyKey: string;
  folioChargeId?: string;
  createdAt: string;
  updatedAt: string;
}

export class RestaurantPosService {
  private static ordersStore: Map<string, PosOrder> = new Map();
  private static idempotencyRegistry: Map<string, string> = new Map(); // idempotencyKey -> orderId

  /**
   * Creates or returns an idempotent POS order.
   */
  static createOrder(params: {
    propertyId: string;
    outletId: string;
    outletName: string;
    tableId?: string;
    tableNumber?: string;
    orderType: PosOrder['orderType'];
    reservationId?: string;
    roomNumber?: string;
    lines: Array<{
      itemId: string;
      itemName: string;
      quantity: number;
      unitPriceCents: number;
      kitchenStation: PosMenuItem['kitchenStation'];
      modifiers?: Array<{ name: string; extraPriceCents: number }>;
      specialInstructions?: string;
    }>;
    idempotencyKey: string;
    taxRatePct?: number;
    serviceChargePct?: number;
  }): { order: PosOrder; isIdempotentReplay: boolean } {
    // Check Idempotency Key
    if (this.idempotencyRegistry.has(params.idempotencyKey)) {
      const existingOrderId = this.idempotencyRegistry.get(params.idempotencyKey)!;
      const existingOrder = this.ordersStore.get(existingOrderId);
      if (existingOrder) {
        return { order: existingOrder, isIdempotentReplay: true };
      }
    }

    if (!params.lines || params.lines.length === 0) {
      throw new Error('POS order must contain at least one line item.');
    }

    let subtotalCents = 0;
    const orderLines: PosOrderLineItem[] = params.lines.map((l, idx) => {
      const modTotal = (l.modifiers ?? []).reduce((s, m) => s + m.extraPriceCents, 0);
      const lineUnit = l.unitPriceCents + modTotal;
      const lineTotal = lineUnit * l.quantity;
      subtotalCents += lineTotal;

      return {
        id: `line_${idx + 1}`,
        itemId: l.itemId,
        itemName: l.itemName,
        quantity: l.quantity,
        unitPriceCents: lineUnit,
        modifiers: l.modifiers,
        lineTotalCents: lineTotal,
        kitchenStation: l.kitchenStation,
        kotStatus: 'PENDING',
        specialInstructions: l.specialInstructions,
      };
    });

    const taxRate = params.taxRatePct ?? 5.0; // 5% GST standard for restaurant services
    const taxCents = Math.round((subtotalCents * taxRate) / 100);
    const serviceChargeRate = params.serviceChargePct ?? 0;
    const serviceChargeCents = Math.round((subtotalCents * serviceChargeRate) / 100);
    const totalCents = subtotalCents + taxCents + serviceChargeCents;

    const orderId = `pos_ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const newOrder: PosOrder = {
      id: orderId,
      orderNumber,
      propertyId: params.propertyId,
      outletId: params.outletId,
      outletName: params.outletName,
      tableId: params.tableId,
      tableNumber: params.tableNumber,
      orderType: params.orderType,
      reservationId: params.reservationId,
      roomNumber: params.roomNumber,
      orderStatus: 'CREATED',
      paymentStatus: 'UNPAID',
      lines: orderLines,
      subtotalCents,
      taxCents,
      serviceChargeCents,
      totalCents,
      idempotencyKey: params.idempotencyKey,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.ordersStore.set(orderId, newOrder);
    this.idempotencyRegistry.set(params.idempotencyKey, orderId);

    return { order: newOrder, isIdempotentReplay: false };
  }

  /**
   * Confirms order and generates KOT stations routing.
   */
  static confirmAndSendToKitchen(orderId: string): {
    order: PosOrder;
    kitchenTickets: Array<{ station: string; items: PosOrderLineItem[] }>;
  } {
    const order = this.ordersStore.get(orderId);
    if (!order) throw new Error('POS Order not found.');

    order.orderStatus = 'SENT_TO_KITCHEN';
    order.lines.forEach((l) => (l.kotStatus = 'SENT'));
    order.updatedAt = new Date().toISOString();

    // Group line items by kitchen station
    const stationMap = new Map<string, PosOrderLineItem[]>();
    for (const line of order.lines) {
      const list = stationMap.get(line.kitchenStation) ?? [];
      list.push(line);
      stationMap.set(line.kitchenStation, list);
    }

    const kitchenTickets = Array.from(stationMap.entries()).map(([station, items]) => ({
      station,
      items,
    }));

    this.ordersStore.set(orderId, order);
    return { order, kitchenTickets };
  }

  /**
   * Records payment via room-charge posting or direct tender.
   */
  static applyPayment(
    orderId: string,
    paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'ROOM_CHARGE',
    folioChargeId?: string
  ): PosOrder {
    const order = this.ordersStore.get(orderId);
    if (!order) throw new Error('POS Order not found.');

    if (order.paymentStatus === 'PAID' || order.paymentStatus === 'ROOM_CHARGED') {
      return order; // Idempotent
    }

    if (paymentMethod === 'ROOM_CHARGE') {
      if (!order.reservationId) {
        throw new Error('Room charge payment requires a valid active reservation.');
      }
      order.paymentStatus = 'ROOM_CHARGED';
      order.folioChargeId = folioChargeId;
    } else {
      order.paymentStatus = 'PAID';
    }

    order.updatedAt = new Date().toISOString();
    this.ordersStore.set(orderId, order);
    return order;
  }

  /**
   * Retrieves order by ID.
   */
  static getOrder(orderId: string): PosOrder | undefined {
    return this.ordersStore.get(orderId);
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.ordersStore.clear();
    this.idempotencyRegistry.clear();
  }
}
