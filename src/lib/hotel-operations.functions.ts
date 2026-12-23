import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { RoomStateEngine, type PhysicalRoomState } from "./operations/room-state.server";
import { FrontDeskService } from "./operations/front-desk.server";
import { HousekeepingService } from "./operations/housekeeping.server";
import { MaintenanceService } from "./operations/maintenance.server";
import { RestaurantPosService } from "./operations/restaurant-pos.server";
import { KitchenDisplayService } from "./operations/kitchen.server";
import { GuestPortalService } from "./operations/guest-portal.server";
import { StoresInventoryService } from "./operations/stores-inventory.server";
import { StaffWorkforceService } from "./operations/staff-workforce.server";
import { AiOperationsSupervisorService } from "./operations/ai-supervisor.server";
import { UnifiedFolioService } from "./operations/unified-folio.server";
import { NightAuditEngine } from "./operations/night-audit.server";
import { RoomAllocationEngine } from "./operations/room-allocation.server";
import { PosCashierService } from "./operations/pos-cashier.server";
import { RecipeCostingService } from "./operations/recipe-costing.server";
import { BanquetOperationsService } from "./operations/banquets.server";
import { OperationalSlaEngine } from "./operations/sla-engine.server";
import { HardwareAdapterGateway } from "./operations/hardware-adapters.server";
import { EnterpriseAiPlatform, ENTERPRISE_AGENTS_CATALOG, type EnterpriseAgentName } from "./operations/enterprise-agents.server";

// In-memory physical rooms store for demo & high-speed state simulation
const ROOMS_STORE = new Map<string, PhysicalRoomState>([
  [
    "room-101",
    {
      roomId: "room-101",
      roomNumber: "101",
      propertyId: "default",
      occupancy: "VACANT",
      housekeeping: "INSPECTED",
      serviceability: "IN_SERVICE",
      assignment: "UNASSIGNED",
      version: 1,
    },
  ],
  [
    "room-102",
    {
      roomId: "room-102",
      roomNumber: "102",
      propertyId: "default",
      occupancy: "OCCUPIED",
      housekeeping: "CLEAN",
      serviceability: "IN_SERVICE",
      assignment: "ASSIGNED",
      assignedReservationId: "res-102",
      version: 2,
    },
  ],
  [
    "room-103",
    {
      roomId: "room-103",
      roomNumber: "103",
      propertyId: "default",
      occupancy: "VACANT",
      housekeeping: "DIRTY",
      serviceability: "IN_SERVICE",
      assignment: "UNASSIGNED",
      version: 1,
    },
  ],
  [
    "room-104",
    {
      roomId: "room-104",
      roomNumber: "104",
      propertyId: "default",
      occupancy: "VACANT",
      housekeeping: "CLEAN",
      serviceability: "OUT_OF_SERVICE",
      assignment: "UNASSIGNED",
      version: 1,
    },
  ],
]);

// ---------------------------------------------------------------- Operations Command Center
export const getOperationsCommandCenterData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ propertyId: z.string().default("default") }).parse(d ?? {}))
  .handler(async ({ data }) => {
    const rooms = Array.from(ROOMS_STORE.values());
    const occupied = rooms.filter((r) => r.occupancy === "OCCUPIED").length;
    const vacantReady = rooms.filter((r) => RoomStateEngine.evaluateReadiness(r).isReady).length;
    const vacantDirty = rooms.filter((r) => r.occupancy === "VACANT" && r.housekeeping === "DIRTY").length;
    const outOfOrder = rooms.filter((r) => r.serviceability !== "IN_SERVICE").length;

    const kitchenOrders = KitchenDisplayService.getStationTickets();
    const activeKitchenCount = kitchenOrders.filter((t) => t.status !== "DELIVERED" && t.status !== "CANCELLED").length;

    const reorderAlerts = StoresInventoryService.getReorderAlerts(data.propertyId);

    const supervisorSummary = AiOperationsSupervisorService.generateSupervisorReport({
      propertyId: data.propertyId,
      businessDate: new Date().toISOString().slice(0, 10),
      departuresPending: 6,
      arrivalsPending: 12,
      dirtyRoomsCount: vacantDirty,
      overdueHousekeepingTasksCount: 1,
      openMaintenanceTicketsCount: outOfOrder,
      outOfServiceRoomsCount: rooms.filter((r) => r.serviceability === "OUT_OF_SERVICE").length,
      activeKitchenOrdersCount: activeKitchenCount,
      delayedKitchenOrdersCount: 0,
      openGuestRequestsCount: 2,
    });

    return {
      kpis: {
        arrivalsToday: 18,
        departuresToday: 14,
        occupiedRooms: occupied,
        vacantReadyRooms: vacantReady,
        vacantDirtyRooms: vacantDirty,
        outOfOrderRooms: outOfOrder,
        openMaintenanceTickets: 2,
        pendingRoomServiceOrders: 3,
        activeKitchenOrders: activeKitchenCount,
        unresolvedGuestRequests: 2,
        overdueHousekeepingTasks: 1,
        reorderAlertsCount: reorderAlerts.length,
      },
      rooms,
      supervisorSummary,
      activeKitchenOrders: kitchenOrders,
      nightAudit: NightAuditEngine.getState(data.propertyId),
      cashierSessions: PosCashierService.listSessions(data.propertyId),
      banquetOrders: BanquetOperationsService.listOrders(data.propertyId),
      hardwareDevices: HardwareAdapterGateway.getDevices(),
      agentsCatalog: Object.values(ENTERPRISE_AGENTS_CATALOG),
    };
  });

// ---------------------------------------------------------------- Front Desk Check-in & Checkout
export const frontDeskCheckIn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      reservationId: z.string(),
      roomId: z.string(),
      guestVerified: z.boolean().default(true),
      issueKeyCard: z.boolean().default(true),
    })
  )
  .handler(async ({ data, context }) => {
    const room = ROOMS_STORE.get(data.roomId);
    if (!room) throw new Error("Room not found.");

    const res = FrontDeskService.processCheckIn({
      reservation: {
        id: data.reservationId,
        propertyId: room.propertyId,
        guestId: "guest_mock_1",
        guestName: "Arun Sharma",
        roomTypeId: "rt_deluxe",
        status: "confirmed",
        checkInDate: new Date().toISOString().slice(0, 10),
        checkOutDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
        unsettledFolioBalanceCents: 0,
      },
      room,
      guestVerified: data.guestVerified,
      issueKeyCard: data.issueKeyCard,
    });

    ROOMS_STORE.set(data.roomId, res.roomState);
    await writeAudit(context.supabase, context.userId, "frontdesk.checkin", "room", data.roomId, {
      reservationId: data.reservationId,
    });

    return res;
  });

export const frontDeskCheckOut = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      reservationId: z.string(),
      roomId: z.string(),
      forceOverrideUnsettledBalance: z.boolean().default(false),
    })
  )
  .handler(async ({ data, context }) => {
    const room = ROOMS_STORE.get(data.roomId);
    if (!room) throw new Error("Room not found.");

    const res = FrontDeskService.processCheckOut({
      reservation: {
        id: data.reservationId,
        propertyId: room.propertyId,
        guestId: "guest_mock_1",
        guestName: "Arun Sharma",
        roomTypeId: "rt_deluxe",
        status: "checked_in",
        checkInDate: new Date().toISOString().slice(0, 10),
        checkOutDate: new Date().toISOString().slice(0, 10),
        unsettledFolioBalanceCents: 0,
      },
      room,
      forceOverrideUnsettledBalance: data.forceOverrideUnsettledBalance,
    });

    ROOMS_STORE.set(data.roomId, res.roomState);
    await writeAudit(context.supabase, context.userId, "frontdesk.checkout", "room", data.roomId, {
      reservationId: data.reservationId,
    });

    return res;
  });

// ---------------------------------------------------------------- Housekeeping Inspection
export const inspectRoomAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      roomId: z.string(),
      passed: z.boolean(),
      score: z.number().default(100),
      notes: z.string().optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const room = ROOMS_STORE.get(data.roomId);
    if (!room) throw new Error("Room not found.");

    const updatedRoom = RoomStateEngine.processInspection(room, data.passed, context.userId);
    ROOMS_STORE.set(data.roomId, updatedRoom);

    await writeAudit(context.supabase, context.userId, "housekeeping.inspection", "room", data.roomId, {
      passed: data.passed,
      score: data.score,
    });

    return updatedRoom;
  });

// ---------------------------------------------------------------- Restaurant POS & KDS
export const createRestaurantOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      outletId: z.string().default("outlet_main_dining"),
      outletName: z.string().default("The Spice Orchid Restaurant"),
      tableNumber: z.string().optional(),
      orderType: z.enum(["DINE_IN", "TAKEAWAY", "ROOM_SERVICE", "COUNTER"]).default("DINE_IN"),
      roomNumber: z.string().optional(),
      reservationId: z.string().optional(),
      items: z.array(
        z.object({
          itemId: z.string(),
          itemName: z.string(),
          quantity: z.number().min(1),
          unitPriceCents: z.number().min(0),
          kitchenStation: z.enum(["HOT_LINE", "PANTRY_COLD", "BAKERY", "BAR", "ROOM_SERVICE_PACK"]).default("HOT_LINE"),
        })
      ),
      idempotencyKey: z.string(),
    })
  )
  .handler(async ({ data, context }) => {
    const { order, isIdempotentReplay } = RestaurantPosService.createOrder({
      propertyId: "default",
      outletId: data.outletId,
      outletName: data.outletName,
      tableNumber: data.tableNumber,
      orderType: data.orderType,
      reservationId: data.reservationId,
      roomNumber: data.roomNumber,
      lines: data.items,
      idempotencyKey: data.idempotencyKey,
    });

    if (!isIdempotentReplay) {
      const { kitchenTickets } = RestaurantPosService.confirmAndSendToKitchen(order.id);
      for (const kt of kitchenTickets) {
        KitchenDisplayService.spawnStationTicket({
          orderId: order.id,
          ticketNumber: `#${order.id.slice(0, 6)}`,
          tableOrRoom: data.tableNumber ? `Table ${data.tableNumber}` : data.roomNumber ? `Room ${data.roomNumber}` : "Counter",
          orderType: data.orderType,
          station: kt.station as any,
          items: kt.items,
        });
      }
    }

    await writeAudit(context.supabase, context.userId, "pos.order.create", "pos_order", order.id, {
      total: order.totalCents,
    });

    return order;
  });

export const getKitchenTicketsData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return KitchenDisplayService.getStationTickets();
  });

export const updateKitchenTicketStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      ticketId: z.string(),
      status: z.enum(["QUEUED", "ACCEPTED", "PREPARING", "READY", "DELIVERED", "CANCELLED"]),
    })
  )
  .handler(async ({ data }) => {
    return KitchenDisplayService.updateTicketStatus(data.ticketId, data.status);
  });

// ---------------------------------------------------------------- Night Audit & Business Date
export const runNightAuditPrecheck = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ propertyId: z.string().default("default") }).parse(d ?? {}))
  .handler(async ({ data }) => {
    return NightAuditEngine.runPrecheck({
      propertyId: data.propertyId,
      activeStays: [
        { id: "res_stay_101", guestName: "Aarav Patel", status: "checked_in", checkOutDate: "2026-11-20" },
      ],
      expectedArrivals: [],
      openCashierSessionsCount: PosCashierService.getOpenSessions(data.propertyId).length,
    });
  });

export const executeNightAuditPosting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ propertyId: z.string().default("default") }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    return NightAuditEngine.executeNightlyRoomPosting({
      propertyId: data.propertyId,
      activeStays: [
        {
          reservationId: "res_stay_101",
          guestName: "Aarav Patel",
          roomNumber: "101",
          nightlyRateCents: 1200000,
          taxRatePct: 12.0,
        },
      ],
      staffId: context.userId,
    });
  });

export const closeNightAuditDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ propertyId: z.string().default("default") }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    return NightAuditEngine.closeDayAndRollForward({
      propertyId: data.propertyId,
      closedByStaffId: context.userId,
      totalDailyRevenueCents: 1200000,
      totalDailyPaymentsCents: 1200000,
      unsettledFoliosCount: 0,
    });
  });

// ---------------------------------------------------------------- Intelligent Room Allocation
export const getRoomAllocationSuggestions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: unknown) =>
      z.object({
        targetRoomTypeId: z.string().default("rt_deluxe"),
        floorPreference: z.enum(["HIGH", "LOW", "GROUND"]).optional(),
        quietZoneRequested: z.boolean().optional(),
      }).parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const rooms = Array.from(ROOMS_STORE.values());
    return RoomAllocationEngine.evaluateCandidates({
      targetRoomTypeId: data.targetRoomTypeId,
      rooms,
      preferences: {
        floorPreference: data.floorPreference,
        quietZoneRequested: data.quietZoneRequested,
      },
    });
  });

// ---------------------------------------------------------------- POS Cashier Sessions
export const openPosCashierSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      outletId: z.string(),
      openingFloatCents: z.number().nonnegative(),
    })
  )
  .handler(async ({ data, context }) => {
    return PosCashierService.openSession({
      propertyId: "default",
      outletId: data.outletId,
      cashierStaffId: context.userId,
      cashierStaffName: "Authorized Cashier",
      openingFloatCents: data.openingFloatCents,
    });
  });

export const closePosCashierSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      sessionId: z.string(),
      actualCashBlindDropCents: z.number().nonnegative(),
    })
  )
  .handler(async ({ data, context }) => {
    return PosCashierService.closeSession({
      sessionId: data.sessionId,
      actualCashBlindDropCents: data.actualCashBlindDropCents,
      managerStaffId: context.userId,
    });
  });

// ---------------------------------------------------------------- Banquets & Events
export const bookBanquetEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      venueId: z.string(),
      venueName: z.string(),
      eventTitle: z.string(),
      clientName: z.string(),
      eventDate: z.string(),
      startTime: z.string(),
      endTime: z.string(),
      expectedAttendees: z.number().int().positive(),
      setupType: z.enum(["ROUND_TABLES", "THEATRE", "CLASSROOM", "COCKTAIL"]).default("ROUND_TABLES"),
      cateringPackageName: z.string(),
      totalAmountCents: z.number().nonnegative(),
      depositPaidCents: z.number().nonnegative(),
    })
  )
  .handler(async ({ data }) => {
    // Register demo venue if not yet present
    BanquetOperationsService.registerVenue({
      id: data.venueId,
      propertyId: "default",
      name: data.venueName,
      maxCapacity: 350,
      hourlyRentalCents: 2500000,
      isAvailable: true,
    });

    return BanquetOperationsService.createEventOrder({
      propertyId: "default",
      venueId: data.venueId,
      venueName: data.venueName,
      eventTitle: data.eventTitle,
      clientName: data.clientName,
      eventDate: data.eventDate,
      startTime: data.startTime,
      endTime: data.endTime,
      expectedAttendees: data.expectedAttendees,
      setupType: data.setupType,
      cateringPackageName: data.cateringPackageName,
      totalAmountCents: data.totalAmountCents,
      depositPaidCents: data.depositPaidCents,
    });
  });

// ---------------------------------------------------------------- Enterprise AI Agent Tool Execution
export const executeEnterpriseAgentToolAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      agentName: z.enum([
        "OperationsSupervisorAgent",
        "FrontDeskCoordinatorAgent",
        "HousekeepingPlannerAgent",
        "MaintenanceAnalystAgent",
        "KitchenOperationsAgent",
        "GuestServiceAgent",
        "InventoryAnalystAgent",
        "NightAuditAssistantAgent",
      ]),
      toolName: z.string(),
      arguments: z.record(z.string(), z.unknown()),
      isHumanAuthorized: z.boolean().default(false),
    })
  )
  .handler(async ({ data }) => {
    return EnterpriseAiPlatform.executeAgentTool({
      agentName: data.agentName as EnterpriseAgentName,
      propertyId: "default",
      toolCall: {
        toolName: data.toolName,
        arguments: data.arguments,
      },
      promptContext: "Enterprise operations command query",
      isHumanAuthorized: data.isHumanAuthorized,
    });
  });
