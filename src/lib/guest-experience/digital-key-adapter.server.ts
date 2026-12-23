/**
 * Phase 12: Digital Room Key Adapter & Access Control Lifecycle
 * Vendor Integrations (Assa Abloy, Salto, Dormakaba), Room Reassignment & Checkout Revocation
 */

import { randomBytes } from 'crypto';

export type LockVendor = 'ASSA_ABLOY' | 'SALTO' | 'DORMAKABA' | 'UNSUPPORTED';

export type DigitalKeyState =
  | 'UNAVAILABLE'
  | 'PROVISIONING'
  | 'ISSUED'
  | 'ACTIVE'
  | 'EXPIRED'
  | 'REVOKED'
  | 'FAILED';

export interface DigitalKeyCredential {
  id: string;
  reservationId: string;
  guestId: string;
  roomNumber: string;
  lockVendor: LockVendor;
  keyState: DigitalKeyState;
  ephemeralTokenMasked: string;
  validFrom: string;
  validTo: string;
  issuedAt: string;
  revokedAt?: string;
  revocationReason?: string;
}

export class DigitalKeyAdapterService {
  private issuedKeys: Map<string, DigitalKeyCredential> = new Map(); // keyId -> Credential
  private stayActiveKeys: Map<string, string> = new Map(); // reservationId -> keyId

  public reset(): void {
    this.issuedKeys.clear();
    this.stayActiveKeys.clear();
  }

  /**
   * Provisions a digital key for an authenticated, checked-in guest.
   */
  public provisionDigitalKey(params: {
    reservationId: string;
    guestId: string;
    roomNumber: string;
    lockVendor: LockVendor;
    isCheckedIn: boolean;
    checkInDate: string;
    checkOutDate: string;
  }): DigitalKeyCredential {
    // 1. Hardware capability check
    if (params.lockVendor === 'UNSUPPORTED') {
      const unavailKey: DigitalKeyCredential = {
        id: `key_unavail_${params.reservationId}`,
        reservationId: params.reservationId,
        guestId: params.guestId,
        roomNumber: params.roomNumber,
        lockVendor: 'UNSUPPORTED',
        keyState: 'UNAVAILABLE',
        ephemeralTokenMasked: 'NONE',
        validFrom: params.checkInDate,
        validTo: params.checkOutDate,
        issuedAt: new Date().toISOString()
      };
      return unavailKey;
    }

    // 2. Stay status check
    if (!params.isCheckedIn) {
      throw new Error('SECURITY_ALERT_KEY_DENIED: Cannot issue digital key before official check-in completion.');
    }

    // 3. Room assignment check
    if (!params.roomNumber) {
      throw new Error('SECURITY_ALERT_KEY_DENIED: Physical room number must be assigned before key issuance.');
    }

    // Revoke any previous key for this stay if re-issuing
    const priorKeyId = this.stayActiveKeys.get(params.reservationId);
    if (priorKeyId) {
      this.revokeKey(priorKeyId, 'REPLACED_BY_NEW_PROVISIONING');
    }

    const keyId = `key_${params.lockVendor.toLowerCase()}_${Date.now()}_${randomBytes(4).toString('hex')}`;
    const rawToken = randomBytes(16).toString('hex');
    const ephemeralTokenMasked = `***ble_${rawToken.slice(-6)}`;

    const credential: DigitalKeyCredential = {
      id: keyId,
      reservationId: params.reservationId,
      guestId: params.guestId,
      roomNumber: params.roomNumber,
      lockVendor: params.lockVendor,
      keyState: 'ISSUED',
      ephemeralTokenMasked,
      validFrom: `${params.checkInDate}T14:00:00Z`,
      validTo: `${params.checkOutDate}T12:00:00Z`,
      issuedAt: new Date().toISOString()
    };

    this.issuedKeys.set(keyId, credential);
    this.stayActiveKeys.set(params.reservationId, keyId);

    return credential;
  }

  public getKeyForStay(reservationId: string): DigitalKeyCredential | undefined {
    const keyId = this.stayActiveKeys.get(reservationId);
    return keyId ? this.issuedKeys.get(keyId) : undefined;
  }

  /**
   * Room move / reassignment:
   * Revokes the digital key for the old room and provisions a key for the new room.
   */
  public reassignRoomKey(params: {
    reservationId: string;
    guestId: string;
    newRoomNumber: string;
    lockVendor: LockVendor;
    checkInDate: string;
    checkOutDate: string;
  }): { oldKeyRevoked: boolean; newKey: DigitalKeyCredential } {
    const priorKeyId = this.stayActiveKeys.get(params.reservationId);
    let oldKeyRevoked = false;

    if (priorKeyId) {
      this.revokeKey(priorKeyId, `ROOM_MOVE_TO_${params.newRoomNumber}`);
      oldKeyRevoked = true;
    }

    const newKey = this.provisionDigitalKey({
      reservationId: params.reservationId,
      guestId: params.guestId,
      roomNumber: params.newRoomNumber,
      lockVendor: params.lockVendor,
      isCheckedIn: true,
      checkInDate: params.checkInDate,
      checkOutDate: params.checkOutDate
    });

    return { oldKeyRevoked, newKey };
  }

  /**
   * Revokes key credential immediately (e.g. at checkout or security incident).
   */
  public revokeKey(keyId: string, reason: string = 'CHECKOUT_REVOCATION'): DigitalKeyCredential {
    const key = this.issuedKeys.get(keyId);
    if (!key) throw new Error(`Digital key not found: ${keyId}`);

    key.keyState = 'REVOKED';
    key.revokedAt = new Date().toISOString();
    key.revocationReason = reason;

    if (this.stayActiveKeys.get(key.reservationId) === keyId) {
      this.stayActiveKeys.delete(key.reservationId);
    }

    return key;
  }

  /**
   * Revokes all active keys for a reservation at checkout.
   */
  public revokeKeysForStay(reservationId: string, reason: string = 'EXPRESS_CHECKOUT'): void {
    const keyId = this.stayActiveKeys.get(reservationId);
    if (keyId) {
      this.revokeKey(keyId, reason);
    }
  }

  /**
   * Non-negotiable security invariant:
   * Rejects any attempt to execute arbitrary remote door unlocks over open internet.
   */
  public attemptRemoteUnlockOverInternet(): never {
    throw new Error('SECURITY_ALERT_REMOTE_UNLOCK_PROHIBITED: Direct remote internet door unlocking is prohibited. Lock access requires BLE/NFC proximity verification at the physical door reader.');
  }
}

export const digitalKeyAdapterService = new DigitalKeyAdapterService();
