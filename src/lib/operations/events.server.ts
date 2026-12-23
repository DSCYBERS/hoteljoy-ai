/**
 * Department Event Integration & Outbox Engine (Phase 4)
 * Formats durable, tenant-scoped operational events with correlation IDs and idempotency tokens.
 */

export type OperationalEventType =
  | 'stay.checked_out'
  | 'room.housekeeping_required'
  | 'housekeeping.task_assigned'
  | 'housekeeping.task_completed'
  | 'housekeeping.inspection_passed'
  | 'maintenance.ticket_created'
  | 'room.out_of_service'
  | 'room.returned_to_service'
  | 'pos.order_created'
  | 'kitchen.order_ready'
  | 'room_service.delivered'
  | 'folio.charge_posted'
  | 'guest.request_created'
  | 'stock.movement_posted';

export interface OperationalDomainEvent<T = Record<string, unknown>> {
  id: string;
  eventType: OperationalEventType;
  propertyId: string;
  correlationId: string;
  idempotencyKey: string;
  occurredAt: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  payload: T;
  schemaVersion: number;
}

export class OperationsEventBus {
  private static eventLog: OperationalDomainEvent<any>[] = [];

  /**
   * Constructs a typed, durable domain event for outbox insertion.
   */
  static createEvent<T = Record<string, unknown>>(params: {
    eventType: OperationalEventType | string;
    propertyId: string;
    correlationId?: string;
    idempotencyKey?: string;
    actorId?: string;
    entityType?: string;
    entityId?: string;
    payload: T;
  }): OperationalDomainEvent<T> {
    const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const correlationId = params.correlationId || `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const idempotencyKey = params.idempotencyKey || `idemp_${eventId}`;

    const event: OperationalDomainEvent<T> = {
      id: eventId,
      eventType: params.eventType as OperationalEventType,
      propertyId: params.propertyId,
      correlationId,
      idempotencyKey,
      occurredAt: new Date().toISOString(),
      actorId: params.actorId,
      entityType: params.entityType,
      entityId: params.entityId,
      payload: params.payload,
      schemaVersion: 1,
    };

    this.eventLog.push(event);
    return event;
  }

  /**
   * Publishes or records an operational domain event.
   */
  static publish<T = Record<string, unknown>>(params: {
    eventType: OperationalEventType | string;
    propertyId: string;
    correlationId?: string;
    idempotencyKey?: string;
    actorId?: string;
    entityType?: string;
    entityId?: string;
    payload: T;
  }): OperationalDomainEvent<T> {
    return this.createEvent(params);
  }

  /**
   * Retrieves log of recorded events.
   */
  static getLog(): OperationalDomainEvent<any>[] {
    return [...this.eventLog];
  }

  /**
   * Clears the in-memory event log for testing.
   */
  static clearLog(): void {
    this.eventLog = [];
  }
}
