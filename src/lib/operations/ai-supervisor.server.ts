/**
 * Hotel AI Operations Supervisor Service (Phase 4)
 * Analyzes operational bottlenecks, drafts shift handovers, and enforces human approval gateways.
 */

export interface OperationalException {
  id: string;
  department: 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'KITCHEN' | 'STORES';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  details: string;
  evidenceRef: string; // e.g. "room_104", "ticket_maint_981", "kot_kt_12"
  suggestedAction: string;
  isActionAutonomous: boolean; // false if requires human sign-off
}

export interface OperationsSupervisorSummary {
  propertyId: string;
  businessDate: string;
  operationalHealthScore: number; // 0 - 100
  activeExceptions: OperationalException[];
  departmentStatuses: {
    frontDesk: { departuresPending: number; arrivalsPending: number };
    housekeeping: { dirtyRoomsCount: number; overdueTasksCount: number };
    maintenance: { openTicketsCount: number; outOfServiceRoomsCount: number };
    kitchen: { activeOrdersCount: number; delayedOrdersCount: number };
    guestRelations: { openRequestsCount: number };
  };
  shiftHandoverSummary: string;
}

export class AiOperationsSupervisorService {
  /**
   * Evaluates operational data across departments and identifies exceptions.
   */
  static generateSupervisorReport(params: {
    propertyId: string;
    businessDate: string;
    departuresPending: number;
    arrivalsPending: number;
    dirtyRoomsCount: number;
    overdueHousekeepingTasksCount: number;
    openMaintenanceTicketsCount: number;
    outOfServiceRoomsCount: number;
    activeKitchenOrdersCount: number;
    delayedKitchenOrdersCount: number;
    openGuestRequestsCount: number;
  }): OperationsSupervisorSummary {
    const exceptions: OperationalException[] = [];
    let healthScore = 100;

    // Check overdue housekeeping
    if (params.overdueHousekeepingTasksCount > 0) {
      healthScore -= params.overdueHousekeepingTasksCount * 5;
      exceptions.push({
        id: `exc_hk_${Date.now()}`,
        department: 'HOUSEKEEPING',
        severity: params.overdueHousekeepingTasksCount > 3 ? 'CRITICAL' : 'WARNING',
        title: `${params.overdueHousekeepingTasksCount} Overdue Housekeeping Task(s)`,
        details: 'Cleaning tasks exceeding standard 45-minute turnover target. Risk of check-in delays.',
        evidenceRef: 'housekeeping_queue',
        suggestedAction: 'Reassign extra housekeeping staff to priority arrival floors.',
        isActionAutonomous: true, // Internal task reprioritization is autonomous
      });
    }

    // Check kitchen delays
    if (params.delayedKitchenOrdersCount > 0) {
      healthScore -= params.delayedKitchenOrdersCount * 8;
      exceptions.push({
        id: `exc_kitch_${Date.now()}`,
        department: 'KITCHEN',
        severity: 'CRITICAL',
        title: `${params.delayedKitchenOrdersCount} Delayed Kitchen Order(s)`,
        details: 'KOT orders exceeding 25-minute preparation threshold on Hot Line.',
        evidenceRef: 'kds_active_queue',
        suggestedAction: 'Alert Sous Chef and notify restaurant floor supervisor.',
        isActionAutonomous: true,
      });
    }

    // Check room outages
    if (params.outOfServiceRoomsCount > 0) {
      healthScore -= params.outOfServiceRoomsCount * 6;
      exceptions.push({
        id: `exc_maint_${Date.now()}`,
        department: 'MAINTENANCE',
        severity: 'WARNING',
        title: `${params.outOfServiceRoomsCount} Room(s) Out of Service`,
        details: 'Structural or maintenance room outage reducing sellable room inventory.',
        evidenceRef: 'room_outages_table',
        suggestedAction: 'Expedite vendor HVAC parts delivery; verify channel manager inventory reduction.',
        isActionAutonomous: false, // Releasing or modifying outage requires human GM sign-off
      });
    }

    // Check open guest requests
    if (params.openGuestRequestsCount > 2) {
      healthScore -= params.openGuestRequestsCount * 3;
      exceptions.push({
        id: `exc_guest_${Date.now()}`,
        department: 'FRONT_DESK',
        severity: 'WARNING',
        title: `${params.openGuestRequestsCount} Unresolved Guest Request(s)`,
        details: 'Guest service requests awaiting staff assignment.',
        evidenceRef: 'guest_service_requests',
        suggestedAction: 'Dispatch bell desk / concierge staff immediately.',
        isActionAutonomous: true,
      });
    }

    const summaryText = `Hotel Operations Summary for ${params.businessDate}: Operational health at ${Math.max(0, healthScore)}%. Front Desk has ${params.arrivalsPending} arrivals remaining and ${params.departuresPending} checkouts pending. Housekeeping has ${params.dirtyRoomsCount} rooms in turnover with ${params.overdueHousekeepingTasksCount} overdue. Kitchen reports ${params.activeKitchenOrdersCount} active orders (${params.delayedKitchenOrdersCount} delayed). ${exceptions.length} exception(s) require supervisor attention.`;

    return {
      propertyId: params.propertyId,
      businessDate: params.businessDate,
      operationalHealthScore: Math.max(0, healthScore),
      activeExceptions: exceptions,
      departmentStatuses: {
        frontDesk: {
          departuresPending: params.departuresPending,
          arrivalsPending: params.arrivalsPending,
        },
        housekeeping: {
          dirtyRoomsCount: params.dirtyRoomsCount,
          overdueTasksCount: params.overdueHousekeepingTasksCount,
        },
        maintenance: {
          openTicketsCount: params.openMaintenanceTicketsCount,
          outOfServiceRoomsCount: params.outOfServiceRoomsCount,
        },
        kitchen: {
          activeOrdersCount: params.activeKitchenOrdersCount,
          delayedOrdersCount: params.delayedKitchenOrdersCount,
        },
        guestRelations: {
          openRequestsCount: params.openGuestRequestsCount,
        },
      },
      shiftHandoverSummary: summaryText,
    };
  }

  /**
   * Enforces human authorization gateway.
   * Bars AI from executing financial reversals, guest relocations, or room releases autonomously.
   */
  static validateActionExecution(actionType: string, isHumanAuthorized: boolean): boolean {
    const highRiskActions = [
      'REFUND_FOLIO',
      'REVERSE_CHARGE',
      'RELOCATE_GUEST',
      'RELEASE_ROOM_OUTAGE',
      'OVERRIDE_ROOM_RATE',
      'MODIFY_STAFF_PERMISSIONS',
    ];

    if (highRiskActions.includes(actionType) && !isHumanAuthorized) {
      throw new Error(`Governance Violation: Action '${actionType}' requires explicit human employee authorization.`);
    }

    return true;
  }
}
