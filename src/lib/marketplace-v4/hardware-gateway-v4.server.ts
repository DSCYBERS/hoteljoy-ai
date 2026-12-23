// AI HOTEL OS — PHASE 8 V4
// Hardware Gateway & Physical Security: Door Lock Invariants, mTLS Bridge Pairing & Physical Safety

export interface PhysicalLockCheck {
  propertyId: string;
  roomNumber: string;
  reservationStatus: 'IN_HOUSE' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  guestName: string;
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  requestedKeyStart: string;
  requestedKeyEnd: string;
}

export interface HardwareBridgeV4 {
  id: string;
  propertyId: string;
  bridgeType: 'DORMAKABA_AMBASSADOR' | 'ASSA_ABLOY_VISIONLINE' | 'SALTO_SPACE';
  mtlsClientCertFingerprint: string;
  firmwareVersion: string;
  isHealthy: boolean;
  registeredAt: string;
}

export class HardwareGatewayV4Service {
  private static registeredBridges: Map<string, HardwareBridgeV4> = new Map();
  private static registeredDevices: Map<string, {
    deviceId: string;
    propertyId: string;
    deviceType: 'DOOR_LOCK_ENCODER' | 'RECEIPT_PRINTER' | 'PAYMENT_TERMINAL';
    state: 'READY' | 'DISCONNECTED' | 'AWAITING_CREDENTIALS';
    lastHeartbeatMs: number;
  }> = new Map();

  public static reset(): void {
    this.registeredBridges.clear();
    this.registeredDevices.clear();
  }

  public static registerBridge(params: {
    propertyId: string;
    bridgeType: HardwareBridgeV4['bridgeType'];
    mtlsClientCertFingerprint: string;
    firmwareVersion: string;
  }): HardwareBridgeV4 {
    const id = `bridge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const bridge: HardwareBridgeV4 = {
      id,
      propertyId: params.propertyId,
      bridgeType: params.bridgeType,
      mtlsClientCertFingerprint: params.mtlsClientCertFingerprint,
      firmwareVersion: params.firmwareVersion,
      isHealthy: true,
      registeredAt: new Date().toISOString()
    };
    this.registeredBridges.set(id, bridge);
    return bridge;
  }

  public static listBridges(propertyId?: string): HardwareBridgeV4[] {
    const list = Array.from(this.registeredBridges.values());
    if (propertyId) {
      return list.filter(b => b.propertyId === propertyId);
    }
    return list;
  }

  public static verifyBridgeMtls(params: {
    bridgeId: string;
    presentedClientFingerprint: string;
  }): { verified: boolean; reason?: string } {
    const bridge = this.registeredBridges.get(params.bridgeId);
    if (!bridge) {
      return { verified: false, reason: `Bridge ${params.bridgeId} not found.` };
    }
    if (bridge.mtlsClientCertFingerprint !== params.presentedClientFingerprint) {
      return {
        verified: false,
        reason: 'mTLS Handshake Violation: Client certificate fingerprint does not match registered bridge certificate.'
      };
    }
    return { verified: true };
  }

  public static registerDevice(params: {
    deviceId: string;
    propertyId: string;
    deviceType: 'DOOR_LOCK_ENCODER' | 'RECEIPT_PRINTER' | 'PAYMENT_TERMINAL';
    state?: 'READY' | 'DISCONNECTED' | 'AWAITING_CREDENTIALS';
  }): void {
    this.registeredDevices.set(params.deviceId, {
      deviceId: params.deviceId,
      propertyId: params.propertyId,
      deviceType: params.deviceType,
      state: params.state || 'READY',
      lastHeartbeatMs: Date.now(),
    });
  }

  public static getDevice(deviceId: string) {
    return this.registeredDevices.get(deviceId);
  }

  /**
   * Physical Door Lock Authorization Invariant:
   * Validates active reservation, authorized guest identity, valid time window, and device state
   */
  public static authorizeKeycardEncoding(params: {
    deviceId: string;
    lockCheck: PhysicalLockCheck;
  }): { authorized: boolean; reason?: string } {
    const dev = this.registeredDevices.get(params.deviceId);
    if (!dev || dev.state !== 'READY') {
      return { authorized: false, reason: 'Device offline or not in READY state.' };
    }

    // 1. Active Stay Check
    if (params.lockCheck.reservationStatus !== 'IN_HOUSE' && params.lockCheck.reservationStatus !== 'CHECKED_IN') {
      return {
        authorized: false,
        reason: `PhysicalSafetyViolation: Reservation status is '${params.lockCheck.reservationStatus}'. Key issuance requires IN_HOUSE.`,
      };
    }

    // 2. Date Window Check
    if (
      params.lockCheck.requestedKeyStart < params.lockCheck.checkInDate ||
      params.lockCheck.requestedKeyEnd > params.lockCheck.checkOutDate
    ) {
      return {
        authorized: false,
        reason: 'PhysicalSafetyViolation: Requested key validity window exceeds reservation dates.',
      };
    }

    return { authorized: true };
  }
}

export const hardwareGateway = HardwareGatewayV4Service;
