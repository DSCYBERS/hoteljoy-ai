// AI HOTEL OS — PHASE 8
// Hotel Hardware Integration Hub: Locks, Printers, Payment Terminals & Local Bridge

export type HardwareDeviceType =
  | 'DOOR_LOCK_ENCODER'
  | 'RECEIPT_PRINTER'
  | 'KITCHEN_PRINTER'
  | 'PAYMENT_TERMINAL'
  | 'CASH_DRAWER';

export type HardwareConnectionState =
  | 'NOT_CONFIGURED'
  | 'AWAITING_CREDENTIALS'
  | 'TESTING'
  | 'READY'
  | 'DEGRADED'
  | 'DISCONNECTED'
  | 'UNSUPPORTED';

export interface HardwareDevice {
  id: string;
  propertyId: string;
  deviceType: HardwareDeviceType;
  manufacturer: string;
  model: string;
  ipAddress?: string;
  state: HardwareConnectionState;
  isSandboxSimulated: boolean;
  lastHeartbeatAt?: string;
  registeredAt: string;
}

export class HardwareHubService {
  private static devices: Map<string, HardwareDevice> = new Map();

  public static reset(): void {
    this.devices.clear();
  }

  /**
   * Registers a hardware device on property
   */
  public static registerDevice(params: {
    propertyId: string;
    deviceType: HardwareDeviceType;
    manufacturer: string;
    model: string;
    ipAddress?: string;
    isSandboxSimulated?: boolean;
  }): HardwareDevice {
    const id = `dev_hw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const device: HardwareDevice = {
      id,
      propertyId: params.propertyId,
      deviceType: params.deviceType,
      manufacturer: params.manufacturer,
      model: params.model,
      ipAddress: params.ipAddress,
      state: 'AWAITING_CREDENTIALS',
      isSandboxSimulated: params.isSandboxSimulated ?? false,
      registeredAt: new Date().toISOString(),
    };

    this.devices.set(id, device);
    return device;
  }

  /**
   * Pair and verify hardware device connectivity
   */
  public static verifyDevice(deviceId: string, success: boolean): HardwareDevice {
    const dev = this.devices.get(deviceId);
    if (!dev) throw new Error(`Device ${deviceId} not found.`);

    if (success) {
      dev.state = 'READY';
      dev.lastHeartbeatAt = new Date().toISOString();
    } else {
      dev.state = 'DISCONNECTED';
    }
    return dev;
  }

  /**
   * Dispatches command to device (e.g. encode keycard or print folio)
   */
  public static executeDeviceCommand(deviceId: string, command: string): { success: boolean; result: string } {
    const dev = this.devices.get(deviceId);
    if (!dev) throw new Error(`Device ${deviceId} not found.`);

    if (dev.state !== 'READY') {
      throw new Error(`DeviceError: Cannot execute command '${command}' on device in state '${dev.state}'.`);
    }

    return {
      success: true,
      result: `Command '${command}' executed on ${dev.manufacturer} ${dev.model} (sandbox: ${dev.isSandboxSimulated})`,
    };
  }

  public static getDevice(deviceId: string): HardwareDevice | undefined {
    return this.devices.get(deviceId);
  }

  public static listDevices(propertyId: string): HardwareDevice[] {
    return Array.from(this.devices.values()).filter((d) => d.propertyId === propertyId);
  }
}
