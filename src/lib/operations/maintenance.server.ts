/**
 * Maintenance & Asset Management Service (Phase 4)
 * Manages work orders, 8-stage ticket lifecycles, spare parts, and room serviceability outages.
 */

import { RoomStateEngine, type PhysicalRoomState } from './room-state.server';

export type TicketStatus =
  | 'OPEN'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'BLOCKED'
  | 'RESOLVED'
  | 'VERIFIED'
  | 'CLOSED';

export type TicketSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL_OUTAGE';

export interface MaintenanceTicket {
  id: string;
  propertyId: string;
  roomId?: string;
  roomNumber?: string;
  assetId?: string;
  title: string;
  description: string;
  category: 'PLUMBING' | 'ELECTRICAL' | 'HVAC' | 'CARPENTRY' | 'ELECTRONICS' | 'STRUCTURAL';
  severity: TicketSeverity;
  status: TicketStatus;
  reportedByUserId: string;
  assignedStaffId?: string | null;
  causesRoomOutage: boolean;
  outageType?: 'OUT_OF_ORDER' | 'OUT_OF_SERVICE';
  partsConsumed: Array<{ partSku: string; partName: string; quantity: number; costCents: number }>;
  totalRepairCostCents: number;
  resolvedAt?: string | null;
  verifiedBySupervisorId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export class MaintenanceService {
  /**
   * Creates a maintenance ticket and applies room outage if necessary.
   */
  static createTicket(
    params: {
      propertyId: string;
      roomId?: string;
      roomNumber?: string;
      assetId?: string;
      title: string;
      description: string;
      category: MaintenanceTicket['category'];
      severity: TicketSeverity;
      reportedByUserId: string;
      causesRoomOutage?: boolean;
    },
    room?: PhysicalRoomState
  ): { ticket: MaintenanceTicket; updatedRoom?: PhysicalRoomState; impactsSellableInventory: boolean } {
    const causesOutage = Boolean(params.causesRoomOutage || params.severity === 'CRITICAL_OUTAGE');
    const outageType = params.severity === 'CRITICAL_OUTAGE' ? 'OUT_OF_SERVICE' : 'OUT_OF_ORDER';

    const ticket: MaintenanceTicket = {
      id: `maint_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      propertyId: params.propertyId,
      roomId: params.roomId,
      roomNumber: params.roomNumber,
      assetId: params.assetId,
      title: params.title,
      description: params.description,
      category: params.category,
      severity: params.severity,
      status: 'OPEN',
      reportedByUserId: params.reportedByUserId,
      causesRoomOutage: causesOutage,
      outageType: causesOutage ? outageType : undefined,
      partsConsumed: [],
      totalRepairCostCents: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    let updatedRoom = room;
    if (causesOutage && room) {
      updatedRoom = RoomStateEngine.processMaintenanceOutage(room, outageType);
    }

    return {
      ticket,
      updatedRoom,
      impactsSellableInventory: causesOutage && outageType === 'OUT_OF_SERVICE',
    };
  }

  /**
   * Progresses ticket lifecycle.
   * Only supervisors can transition to VERIFIED and restore room to service.
   */
  static updateTicketStatus(params: {
    ticket: MaintenanceTicket;
    newStatus: TicketStatus;
    actingStaffId: string;
    isSupervisor: boolean;
    notes?: string;
    partsUsed?: Array<{ partSku: string; partName: string; quantity: number; costCents: number }>;
    room?: PhysicalRoomState;
  }): { ticket: MaintenanceTicket; updatedRoom?: PhysicalRoomState } {
    const { ticket, newStatus, actingStaffId, isSupervisor, room } = params;

    // Validation: Only supervisors can verify tickets and release rooms back to service
    if (newStatus === 'VERIFIED' && !isSupervisor) {
      throw new Error('Unauthorized: Verification and room service release requires supervisor role.');
    }

    const parts = params.partsUsed || ticket.partsConsumed;
    const totalPartsCost = parts.reduce((s, p) => s + p.costCents * p.quantity, 0);

    const updatedTicket: MaintenanceTicket = {
      ...ticket,
      status: newStatus,
      partsConsumed: parts,
      totalRepairCostCents: totalPartsCost,
      verifiedBySupervisorId: newStatus === 'VERIFIED' ? actingStaffId : ticket.verifiedBySupervisorId,
      resolvedAt: newStatus === 'RESOLVED' || newStatus === 'VERIFIED' ? new Date().toISOString() : ticket.resolvedAt,
      updatedAt: new Date().toISOString(),
    };

    let updatedRoom = room;
    // When verified or closed, restore room to IN_SERVICE if it was blocked
    if ((newStatus === 'VERIFIED' || newStatus === 'CLOSED') && room && room.serviceability !== 'IN_SERVICE') {
      updatedRoom = RoomStateEngine.restoreToService(room);
    }

    return { ticket: updatedTicket, updatedRoom };
  }
}
