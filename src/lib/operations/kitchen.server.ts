/**
 * Kitchen Display System (KDS) Service (Phase 4)
 * Manages live station queues, course tracking, preparation timers, and status updates.
 */

import type { PosOrderLineItem } from './restaurant-pos.server';

export interface KitchenTicketItem {
  id: string;
  itemName: string;
  quantity: number;
  modifiers?: Array<{ name: string; extraPriceCents: number }>;
  specialInstructions?: string;
  status: 'QUEUED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'DELIVERED' | 'CANCELLED';
}

export interface KitchenStationTicket {
  id: string;
  orderId: string;
  ticketNumber: string;
  tableOrRoom: string;
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'ROOM_SERVICE' | 'COUNTER';
  station: 'HOT_LINE' | 'PANTRY_COLD' | 'BAKERY' | 'BAR' | 'ROOM_SERVICE_PACK';
  items: KitchenTicketItem[];
  status: 'QUEUED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'DELIVERED' | 'CANCELLED';
  prepTimeMinutesTarget: number;
  preparationStartedAt?: string | null;
  readyAt?: string | null;
  dispatchedAt?: string | null;
  isDelayed: boolean;
  createdAt: string;
}

export class KitchenDisplayService {
  private static ticketsStore: Map<string, KitchenStationTicket> = new Map();

  /**
   * Spawns a kitchen station ticket from a confirmed POS order.
   */
  static spawnStationTicket(params: {
    orderId: string;
    ticketNumber: string;
    tableOrRoom: string;
    orderType: KitchenStationTicket['orderType'];
    station: KitchenStationTicket['station'];
    items: PosOrderLineItem[];
    prepTimeMinutesTarget?: number;
  }): KitchenStationTicket {
    const ticketId = `kt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ticketItems: KitchenTicketItem[] = params.items.map((i) => ({
      id: i.id,
      itemName: i.itemName,
      quantity: i.quantity,
      modifiers: i.modifiers,
      specialInstructions: i.specialInstructions,
      status: 'QUEUED',
    }));

    const ticket: KitchenStationTicket = {
      id: ticketId,
      orderId: params.orderId,
      ticketNumber: params.ticketNumber,
      tableOrRoom: params.tableOrRoom,
      orderType: params.orderType,
      station: params.station,
      items: ticketItems,
      status: 'QUEUED',
      prepTimeMinutesTarget: params.prepTimeMinutesTarget ?? 20,
      isDelayed: false,
      createdAt: new Date().toISOString(),
    };

    this.ticketsStore.set(ticketId, ticket);
    return ticket;
  }

  /**
   * Updates status of a kitchen ticket (e.g. ACCEPTED -> PREPARING -> READY -> DELIVERED).
   */
  static updateTicketStatus(
    ticketId: string,
    newStatus: KitchenStationTicket['status']
  ): KitchenStationTicket {
    const ticket = this.ticketsStore.get(ticketId);
    if (!ticket) throw new Error('Kitchen ticket not found.');

    ticket.status = newStatus;
    if (newStatus === 'PREPARING' && !ticket.preparationStartedAt) {
      ticket.preparationStartedAt = new Date().toISOString();
    } else if (newStatus === 'READY') {
      ticket.readyAt = new Date().toISOString();
      ticket.items.forEach((i) => {
        if (i.status !== 'CANCELLED') i.status = 'READY';
      });
    } else if (newStatus === 'DELIVERED') {
      ticket.dispatchedAt = new Date().toISOString();
      ticket.items.forEach((i) => {
        if (i.status !== 'CANCELLED') i.status = 'DELIVERED';
      });
    }

    this.ticketsStore.set(ticketId, ticket);
    return ticket;
  }

  /**
   * Safely cancels an item on a kitchen ticket.
   */
  static cancelTicketItem(
    ticketId: string,
    itemId: string,
    reason: string
  ): { ticket: KitchenStationTicket; itemCancelled: KitchenTicketItem; wasAlreadyPrepared: boolean } {
    const ticket = this.ticketsStore.get(ticketId);
    if (!ticket) throw new Error('Kitchen ticket not found.');

    const item = ticket.items.find((i) => i.id === itemId);
    if (!item) throw new Error('Ticket item not found.');

    const wasAlreadyPrepared = item.status === 'READY';
    item.status = 'CANCELLED';

    // If all items cancelled, ticket is cancelled
    if (ticket.items.every((i) => i.status === 'CANCELLED')) {
      ticket.status = 'CANCELLED';
    }

    this.ticketsStore.set(ticketId, ticket);
    return { ticket, itemCancelled: item, wasAlreadyPrepared };
  }

  /**
   * Lists active kitchen tickets for a station.
   */
  static getStationTickets(station?: KitchenStationTicket['station']): KitchenStationTicket[] {
    const all = Array.from(this.ticketsStore.values());
    if (!station) return all;
    return all.filter((t) => t.station === station);
  }

  /**
   * Resets in-memory store for testing.
   */
  static reset(): void {
    this.ticketsStore.clear();
  }
}
