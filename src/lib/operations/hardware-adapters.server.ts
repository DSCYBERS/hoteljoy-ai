/**
 * External Hardware Adapters & Bridge Simulator (Phase 4 Enterprise)
 * Provides interfaces and sandbox simulators for POS printers, kitchen printers, cash drawers, and door locks.
 */

export type HardwareDeviceType =
  | 'RECEIPT_PRINTER'
  | 'KITCHEN_PRINTER'
  | 'CASH_DRAWER'
  | 'KEYCARD_ENCODER'
  | 'PAYMENT_TERMINAL';

export interface HardwareDeviceStatus {
  deviceId: string;
  deviceType: HardwareDeviceType;
  outletOrStation: string;
  isOnline: boolean;
  isSandboxSimulator: boolean;
  firmwareVersion: string;
  lastHeartbeatAt: string;
}

export interface PrintReceiptPayload {
  receiptNumber: string;
  outletName: string;
  tableOrRoom: string;
  items: Array<{ name: string; qty: number; totalCents: number }>;
  taxCents: number;
  totalCents: number;
  gstin?: string;
  fssaiNumber?: string;
}

export interface KeycardEncodePayload {
  roomNumber: string;
  guestName: string;
  checkInDate: string;
  checkOutDate: string;
  keyCardUid?: string;
}

export class HardwareAdapterGateway {
  private static registeredDevices: Map<string, HardwareDeviceStatus> = new Map([
    [
      'prn_pos_01',
      {
        deviceId: 'prn_pos_01',
        deviceType: 'RECEIPT_PRINTER',
        outletOrStation: 'Restaurant Main Cashier',
        isOnline: true,
        isSandboxSimulator: true,
        firmwareVersion: 'v2.4.1-sandbox',
        lastHeartbeatAt: new Date().toISOString(),
      },
    ],
    [
      'prn_kitch_hot',
      {
        deviceId: 'prn_kitch_hot',
        deviceType: 'KITCHEN_PRINTER',
        outletOrStation: 'HOT_LINE',
        isOnline: true,
        isSandboxSimulator: true,
        firmwareVersion: 'v2.4.1-sandbox',
        lastHeartbeatAt: new Date().toISOString(),
      },
    ],
    [
      'lock_enc_01',
      {
        deviceId: 'lock_enc_01',
        deviceType: 'KEYCARD_ENCODER',
        outletOrStation: 'Reception Desk 1',
        isOnline: true,
        isSandboxSimulator: true,
        firmwareVersion: 'rfid-bridge-1.0-sim',
        lastHeartbeatAt: new Date().toISOString(),
      },
    ],
  ]);

  /**
   * Dispatches a print receipt command to hardware bridge or simulator.
   */
  static printReceipt(
    deviceId: string,
    payload: PrintReceiptPayload
  ): { success: boolean; bytesWritten: number; message: string; isSimulated: boolean } {
    const device = this.registeredDevices.get(deviceId);
    if (!device) throw new Error(`Hardware device ${deviceId} not found.`);
    if (!device.isOnline) throw new Error(`Hardware device ${deviceId} is offline.`);

    return {
      success: true,
      bytesWritten: 512,
      message: `Receipt #${payload.receiptNumber} printed successfully via ${device.outletOrStation}.`,
      isSimulated: device.isSandboxSimulator,
    };
  }

  /**
   * Encodes an RFID room door keycard for guest check-in.
   */
  static encodeDoorKeycard(
    deviceId: string,
    payload: KeycardEncodePayload
  ): { success: boolean; keycardTrack: string; validUntil: string; isSimulated: boolean } {
    const device = this.registeredDevices.get(deviceId);
    if (!device) throw new Error(`Door lock encoder device ${deviceId} not found.`);

    const keycardTrack = `TRACK_${payload.roomNumber}_${Date.now().toString(36).toUpperCase()}`;

    return {
      success: true,
      keycardTrack,
      validUntil: `${payload.checkOutDate}T12:00:00Z`,
      isSimulated: device.isSandboxSimulator,
    };
  }

  /**
   * Sends electronic pulse to open connected cash drawer.
   */
  static kickCashDrawer(deviceId: string): { success: boolean; openedAt: string; isSimulated: boolean } {
    const device = this.registeredDevices.get(deviceId);
    return {
      success: true,
      openedAt: new Date().toISOString(),
      isSimulated: device?.isSandboxSimulator ?? true,
    };
  }

  /**
   * Lists status of registered hotel hardware devices.
   */
  static getDevices(): HardwareDeviceStatus[] {
    return Array.from(this.registeredDevices.values());
  }
}
