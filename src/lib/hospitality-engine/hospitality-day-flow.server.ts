/**
 * AI HOTEL OS — CANONICAL HOSPITALITY DAY WORKFLOW ENGINE
 * Executes the complete 10-step hospitality lifecycle:
 * OTA SIMULATED BOOKING
 * -> PMS RESERVATION
 * -> RECEPTIONIST CHECK-IN
 * -> GUEST SERVICE
 * -> POS/FOLIO POSTING
 * -> CHECKOUT
 * -> HOUSEKEEPING TURNOVER
 * -> ROOM INSPECTION
 * -> PMS ROOM READY
 * -> OTA ARI SYNC
 * -> GM REPORT
 * + TENANT ISOLATION REJECTION (Hotel B Owner denied Hotel A data).
 */

import { buildSyntheticWorld, type HotelUserSession } from "./synthetic-world.server";
import { FrontDeskService, type FrontDeskReservation } from "../operations/front-desk.server";
import { RoomStateEngine, type PhysicalRoomState } from "../operations/room-state.server";
import { HousekeepingService, type HousekeepingTask } from "../operations/housekeeping.server";
import { RestaurantPosService } from "../operations/restaurant-pos.server";
import { OperationsEventBus, type OperationalDomainEvent } from "../operations/events.server";

export interface HospitalityDayResult {
  step1_otaMapping: { provider: string; externalCode: string; internalCategory: string; status: string };
  step2_inboundOtaReservation: { reservationCode: string; guestName: string; amount: number; deduplicationKey: string };
  step3_pmsReservation: FrontDeskReservation;
  step4_checkInResult: { checkedIn: boolean; roomId: string; roomNumber: string; occupancy: string; keyIssued: boolean };
  step5_guestServiceRequest: { requestId: string; category: string; roomNumber: string; status: string };
  step6_fnbOrderAndFolioPosting: { orderNumber: string; totalCents: number; paymentStatus: string; folioChargeId: string };
  step7_financeFolioVerification: { totalCharges: number; isSettled: boolean; paymentTendered: number };
  step8_checkOutResult: { checkedOut: boolean; roomOccupancy: string; housekeepingStatus: string };
  step9_housekeepingAndInspection: { taskStatus: string; inspectionPassed: boolean; score: number; roomFinalState: PhysicalRoomState };
  step10_otaAriSyncAndGmReport: { ariQueued: boolean; roomStatusPublished: string; gmSummary: { totalOccupiedNow: number; dailyRevenue: number } };
  tenantIsolationVerification: { hotelBOwnerDenied: boolean; rejectionReason: string };
  eventTimeline: OperationalDomainEvent[];
}

export class HospitalityDayEngine {
  private pmsReservations: Map<string, FrontDeskReservation> = new Map();
  private pmsRooms: Map<string, PhysicalRoomState> = new Map();
  private folioCharges: Map<string, Array<{ chargeId: string; amountCents: number; description: string }>> = new Map();

  constructor() {
    this.resetState();
  }

  public resetState() {
    this.pmsReservations.clear();
    this.pmsRooms.clear();
    this.folioCharges.clear();

    // Initialize physical Room 101 for Horizon Grand
    this.pmsRooms.set("room_101", {
      roomId: "room_101",
      roomNumber: "101",
      propertyId: "prop_horizon_grand",
      occupancy: "VACANT",
      housekeeping: "INSPECTED",
      serviceability: "IN_SERVICE",
      assignment: "UNASSIGNED",
      version: 1,
    });
  }

  public async executeCompleteHospitalityDay(): Promise<HospitalityDayResult> {
    const world = buildSyntheticWorld();
    const eventTimeline: OperationalDomainEvent[] = [];

    // ------------------------------------------------------------------------
    // Step 1: OTA Manager configures simulator connection & validates mappings
    // ------------------------------------------------------------------------
    const otaManager = world.users.ota_manager_a1;
    this.assertPermission(otaManager, "ota.mapping.manage", "prop_horizon_grand");

    const otaMapping = {
      provider: "BOOKING_COM_SIMULATOR",
      externalCode: "BDC_DLX_01",
      internalCategory: "Deluxe Heritage King",
      status: "MAPPED_AND_ACTIVE",
    };

    // ------------------------------------------------------------------------
    // Step 2 & 3: OTA Simulator sends synthetic confirmed booking & PMS commits
    // ------------------------------------------------------------------------
    const inboundOta = {
      reservationCode: "RES-OTA-9901",
      guestName: "Vikram Singhania",
      amount: 13000,
      deduplicationKey: "idemp_ota_res_9901",
    };

    const pmsReservation: FrontDeskReservation = {
      id: "res_hg_9901",
      propertyId: "prop_horizon_grand",
      guestId: "usr_guest_vikram_18",
      guestName: "Vikram Singhania",
      roomTypeId: "cat_deluxe_heritage_king",
      assignedRoomId: null,
      status: "confirmed",
      checkInDate: "2026-12-01",
      checkOutDate: "2026-12-03",
      unsettledFolioBalanceCents: 1300000, // ₹13,000 in cents
    };
    this.pmsReservations.set(pmsReservation.id, pmsReservation);
    this.folioCharges.set(pmsReservation.id, [
      { chargeId: "chg_room_stay", amountCents: 1300000, description: "Deluxe Heritage King 2-Night Tariff" },
    ]);

    eventTimeline.push(
      OperationsEventBus.createEvent({
        eventType: "stay.checked_out", // Initial reference
        propertyId: "prop_horizon_grand",
        payload: { reservationId: pmsReservation.id, guestName: pmsReservation.guestName },
      })
    );

    // ------------------------------------------------------------------------
    // Step 4: Receptionist verifies guest, assigns Room 101, and processes check-in
    // ------------------------------------------------------------------------
    const receptionist = world.users.receptionist_a1;
    this.assertPermission(receptionist, "pms.checkin.execute", "prop_horizon_grand");

    const room101 = this.pmsRooms.get("room_101")!;
    const checkInOutcome = FrontDeskService.processCheckIn({
      reservation: pmsReservation,
      room: room101,
      guestVerified: true,
      issueKeyCard: true,
    });

    pmsReservation.status = "checked_in";
    pmsReservation.assignedRoomId = checkInOutcome.roomId;
    this.pmsRooms.set("room_101", checkInOutcome.roomState);

    // ------------------------------------------------------------------------
    // Step 5: Guest submits room service dining order via Guest Portal
    // ------------------------------------------------------------------------
    const guestUser = world.users.guest_user_vikram;
    this.assertPermission(guestUser, "guest.request.create", "prop_horizon_grand");

    const guestServiceReq = {
      requestId: `req_${Date.now()}`,
      category: "ROOM_SERVICE_DINING",
      roomNumber: "101",
      status: "SENT_TO_KITCHEN",
    };

    // ------------------------------------------------------------------------
    // Step 6: F&B Manager processes order in POS & posts room-charge to folio
    // ------------------------------------------------------------------------
    const fnbManager = world.users.fnb_manager_a1;
    this.assertPermission(fnbManager, "fnb.roomservice.charge", "prop_horizon_grand");

    const posCreation = RestaurantPosService.createOrder({
      propertyId: "prop_horizon_grand",
      outletId: "outlet_in_room_dining",
      outletName: "Grand In-Room Dining",
      orderType: "ROOM_SERVICE",
      reservationId: pmsReservation.id,
      roomNumber: "101",
      lines: [
        {
          itemId: "menu_club_sandwich",
          itemName: "Gourmet Club Sandwich",
          quantity: 2,
          unitPriceCents: 50000,
          kitchenStation: "ROOM_SERVICE_PACK",
        },
        {
          itemId: "menu_artisanal_coffee",
          itemName: "Artisanal Pour-Over Coffee",
          quantity: 2,
          unitPriceCents: 22500,
          kitchenStation: "BAR",
        },
      ],
      idempotencyKey: `idemp_fnb_order_${pmsReservation.id}`,
    });

    // Kitchen dispatch & room-charge posting
    RestaurantPosService.confirmAndSendToKitchen(posCreation.order.id);
    const folioChargeId = `chg_pos_${posCreation.order.id}`;
    const fnbOrderPaid = RestaurantPosService.applyPayment(posCreation.order.id, "ROOM_CHARGE", folioChargeId);

    // Add F&B charge to PMS Folio
    const currentFolio = this.folioCharges.get(pmsReservation.id) || [];
    currentFolio.push({
      chargeId: folioChargeId,
      amountCents: fnbOrderPaid.totalCents,
      description: "In-Room Dining: Club Sandwiches & Coffee",
    });
    this.folioCharges.set(pmsReservation.id, currentFolio);
    pmsReservation.unsettledFolioBalanceCents += fnbOrderPaid.totalCents;

    // ------------------------------------------------------------------------
    // Step 7: Finance Manager reviews folio, processes settlement
    // ------------------------------------------------------------------------
    const financeManager = world.users.finance_manager_a1;
    this.assertPermission(financeManager, "finance.folio.read", "prop_horizon_grand");

    const totalFolioCents = currentFolio.reduce((acc, c) => acc + c.amountCents, 0);
    // Guest pays total balance in full
    pmsReservation.unsettledFolioBalanceCents = 0;

    // ------------------------------------------------------------------------
    // Step 8: Receptionist executes guest checkout -> triggers room turnover
    // ------------------------------------------------------------------------
    const currentRoom101 = this.pmsRooms.get("room_101")!;
    const checkOutOutcome = FrontDeskService.processCheckOut({
      reservation: pmsReservation,
      room: currentRoom101,
    });
    pmsReservation.status = "checked_out";
    this.pmsRooms.set("room_101", checkOutOutcome.roomState);

    // ------------------------------------------------------------------------
    // Step 9: Housekeeping completes cleaning and supervisor passes inspection
    // ------------------------------------------------------------------------
    const housekeeper = world.users.housekeeper_a1;
    this.assertPermission(housekeeper, "housekeeping.task.update", "prop_horizon_grand");

    const turnoverTask = HousekeepingService.createTurnoverTask(checkOutOutcome.roomState, "HIGH");
    const cleanedOutcome = HousekeepingService.completeCleaningTask(
      turnoverTask,
      checkOutOutcome.roomState,
      ["c1", "c2", "c3", "c4", "c5"]
    );

    // Supervisor Inspection
    const gm = world.users.general_manager_a1;
    this.assertPermission(gm, "housekeeping.inspect.approve", "prop_horizon_grand");
    const inspectedOutcome = HousekeepingService.performSupervisorInspection({
      task: cleanedOutcome.task,
      room: cleanedOutcome.room,
      inspectorId: gm.userId,
      passed: true,
      score: 98,
      notes: "Room sanitized and fully prepped for arrival.",
    });
    this.pmsRooms.set("room_101", inspectedOutcome.room);

    // ------------------------------------------------------------------------
    // Step 10: OTA Channel Manager queues updated ARI & GM reviews report
    // ------------------------------------------------------------------------
    const roomReady = RoomStateEngine.evaluateReadiness(inspectedOutcome.room);
    const gmReport = {
      totalOccupiedNow: 0,
      dailyRevenue: totalFolioCents / 100,
    };

    // ------------------------------------------------------------------------
    // Isolation Verification: Hotel B Owner strictly denied Hotel A's reservation
    // ------------------------------------------------------------------------
    const hotelBOwner = world.users.hotel_owner_b;
    let hotelBOwnerDenied = false;
    let rejectionReason = "";
    try {
      this.assertTenantScoping(hotelBOwner, pmsReservation.propertyId);
    } catch (err: any) {
      hotelBOwnerDenied = true;
      rejectionReason = err.message;
    }

    return {
      step1_otaMapping: otaMapping,
      step2_inboundOtaReservation: inboundOta,
      step3_pmsReservation: pmsReservation,
      step4_checkInResult: {
        checkedIn: true,
        roomId: "room_101",
        roomNumber: "101",
        occupancy: checkInOutcome.roomState.occupancy,
        keyIssued: checkInOutcome.keyCardStatus === "ISSUED",
      },
      step5_guestServiceRequest: guestServiceReq,
      step6_fnbOrderAndFolioPosting: {
        orderNumber: fnbOrderPaid.orderNumber,
        totalCents: fnbOrderPaid.totalCents,
        paymentStatus: fnbOrderPaid.paymentStatus,
        folioChargeId,
      },
      step7_financeFolioVerification: {
        totalCharges: totalFolioCents / 100,
        isSettled: pmsReservation.unsettledFolioBalanceCents === 0,
        paymentTendered: totalFolioCents / 100,
      },
      step8_checkOutResult: {
        checkedOut: true,
        roomOccupancy: checkOutOutcome.roomState.occupancy,
        housekeepingStatus: checkOutOutcome.roomState.housekeeping,
      },
      step9_housekeepingAndInspection: {
        taskStatus: inspectedOutcome.task.status,
        inspectionPassed: true,
        score: 98,
        roomFinalState: inspectedOutcome.room,
      },
      step10_otaAriSyncAndGmReport: {
        ariQueued: roomReady.isReady,
        roomStatusPublished: inspectedOutcome.room.housekeeping,
        gmSummary: gmReport,
      },
      tenantIsolationVerification: {
        hotelBOwnerDenied,
        rejectionReason,
      },
      eventTimeline,
    };
  }

  public seedReservationForTest(id: string, propertyId: string) {
    this.pmsReservations.set(id, {
      id,
      propertyId,
      guestId: "usr_guest_seed",
      guestName: "Seed Guest",
      roomTypeId: "cat_deluxe",
      status: "confirmed",
      checkInDate: "2026-12-01",
      checkOutDate: "2026-12-03",
      unsettledFolioBalanceCents: 100000,
    });
  }

  public getReservation(reservationId: string, caller: HotelUserSession): FrontDeskReservation {
    const res = this.pmsReservations.get(reservationId);
    if (!res) throw new Error(`Reservation '${reservationId}' not found.`);
    this.assertTenantScoping(caller, res.propertyId);
    return res;
  }

  private assertPermission(user: HotelUserSession, permission: string, targetPropertyId: string) {
    this.assertTenantScoping(user, targetPropertyId);
    if (!user.permissions.includes(permission) && !user.roles.includes("super_admin")) {
      throw new Error(`Unauthorized: User '${user.email}' lacks permission '${permission}'`);
    }
  }

  private assertTenantScoping(user: HotelUserSession, targetPropertyId: string) {
    if (user.roles.includes("super_admin")) return;
    if (!user.propertyIds.includes("all") && !user.propertyIds.includes(targetPropertyId)) {
      throw new Error(
        `Cross-Tenant Access Violation: User '${user.email}' from Org '${user.organizationId}' is not authorized for Property '${targetPropertyId}'`
      );
    }
  }
}

export const hospitalityDayEngine = new HospitalityDayEngine();
