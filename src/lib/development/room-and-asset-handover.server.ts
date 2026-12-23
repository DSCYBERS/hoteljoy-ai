/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Room-by-Room Opening Readiness & Physical Asset Handover Registry
 *
 * Implements physical room acceptance workflows, PMS canonical mapping, defect blockers,
 * and handover of as-built asset packages into Phase 4 Maintenance & Phase 10 IoT.
 */

import { fieldAndSafety } from './field-and-safety.server';

export type RoomPhysicalStatus =
  | 'CONSTRUCTION_IN_PROGRESS'
  | 'INSTALLATION_COMPLETE'
  | 'INSPECTION_REQUIRED'
  | 'DEFECTS_OPEN'
  | 'COMMISSIONING_VERIFIED'
  | 'OPERATOR_INSPECTION'
  | 'HOUSEKEEPING_DEEP_CLEAN'
  | 'PHYSICALLY_ACCEPTED'
  | 'RELEASED_TO_PMS_CONTROL';

export interface PhysicalRoomRecord {
  readinessId: string;
  projectId: string;
  roomNumber: string;
  pmsRoomId?: string; // Canonical Phase 1 PMS room ID
  floorNumber: number;
  physicalStatus: RoomPhysicalStatus;
  openDefectCount: number;
  housekeepingCleaned: boolean;
  lifeSafetyCleared: boolean;
  physicallyAccepted: boolean;
  releasedToPms: boolean;
  acceptedBy?: string;
  acceptedAt?: string;
}

export interface HandoverAssetRecord {
  assetTag: string;
  projectId: string;
  systemCode: string;
  name: string;
  manufacturer: string;
  modelNumber: string;
  serialNumber: string;
  location: string;
  warrantyExpirationDate: string;
  hasOmManual: boolean;
  omManualDocRef?: string;
  status: 'PENDING_DOCUMENTATION' | 'VERIFIED_HANDOVER_READY' | 'ACCEPTED_BY_OPERATOR';
}

export class RoomAndAssetHandoverService {
  private rooms = new Map<string, PhysicalRoomRecord>(); // readinessId -> room
  private assets = new Map<string, HandoverAssetRecord>(); // assetTag -> asset

  public registerRoom(params: {
    projectId: string;
    roomNumber: string;
    floorNumber: number;
    pmsRoomId?: string;
  }): PhysicalRoomRecord {
    const readinessId = `rm_${params.projectId}_${params.roomNumber}`;
    const room: PhysicalRoomRecord = {
      readinessId,
      projectId: params.projectId,
      roomNumber: params.roomNumber,
      pmsRoomId: params.pmsRoomId,
      floorNumber: params.floorNumber,
      physicalStatus: 'CONSTRUCTION_IN_PROGRESS',
      openDefectCount: 0,
      housekeepingCleaned: false,
      lifeSafetyCleared: false,
      physicallyAccepted: false,
      releasedToPms: false,
    };
    this.rooms.set(readinessId, room);
    return room;
  }

  public inspectRoom(projectId: string, roomNumber: string): PhysicalRoomRecord {
    const readinessId = `rm_${projectId}_${roomNumber}`;
    const room = this.rooms.get(readinessId);
    if (!room) throw new Error(`Room ${roomNumber} not found in project ${projectId}`);

    // Check open critical defects in fieldAndSafety service
    const defects = fieldAndSafety.getActiveCriticalDefects(projectId, roomNumber);
    room.openDefectCount = defects.length;

    if (defects.length > 0) {
      room.physicalStatus = 'DEFECTS_OPEN';
      room.physicallyAccepted = false;
      return room;
    }

    room.physicalStatus = 'COMMISSIONING_VERIFIED';
    return room;
  }

  public completeHousekeeping(projectId: string, roomNumber: string): PhysicalRoomRecord {
    const readinessId = `rm_${projectId}_${roomNumber}`;
    const room = this.rooms.get(readinessId);
    if (!room) throw new Error(`Room ${roomNumber} not found`);

    room.housekeepingCleaned = true;
    room.physicalStatus = 'HOUSEKEEPING_DEEP_CLEAN';
    return room;
  }

  public acceptPhysicalRoom(projectId: string, roomNumber: string, acceptedBy: string): PhysicalRoomRecord {
    const readinessId = `rm_${projectId}_${roomNumber}`;
    const room = this.rooms.get(readinessId);
    if (!room) throw new Error(`Room ${roomNumber} not found`);

    if (room.openDefectCount > 0) {
      throw new Error(`Cannot accept Room ${roomNumber}: ${room.openDefectCount} unresolved defects exist.`);
    }

    if (!room.housekeepingCleaned) {
      throw new Error(`Cannot accept Room ${roomNumber}: Housekeeping deep clean incomplete.`);
    }

    room.physicallyAccepted = true;
    room.physicalStatus = 'PHYSICALLY_ACCEPTED';
    room.acceptedBy = acceptedBy;
    room.acceptedAt = new Date().toISOString();
    return room;
  }

  public releaseRoomToPms(projectId: string, roomNumber: string, pmsRoomId: string): PhysicalRoomRecord {
    const readinessId = `rm_${projectId}_${roomNumber}`;
    const room = this.rooms.get(readinessId);
    if (!room) throw new Error(`Room ${roomNumber} not found`);

    if (!room.physicallyAccepted) {
      throw new Error(`Cannot release Room ${roomNumber} to PMS: Room is not physically accepted.`);
    }

    room.pmsRoomId = pmsRoomId;
    room.releasedToPms = true;
    room.physicalStatus = 'RELEASED_TO_PMS_CONTROL';
    return room;
  }

  public registerAssetForHandover(asset: HandoverAssetRecord): HandoverAssetRecord {
    if (!asset.hasOmManual || !asset.omManualDocRef) {
      asset.status = 'PENDING_DOCUMENTATION';
    } else {
      asset.status = 'VERIFIED_HANDOVER_READY';
    }
    this.assets.set(asset.assetTag, asset);
    return asset;
  }

  public getRoom(projectId: string, roomNumber: string): PhysicalRoomRecord | undefined {
    return this.rooms.get(`rm_${projectId}_${roomNumber}`);
  }

  public listRooms(projectId: string): PhysicalRoomRecord[] {
    return Array.from(this.rooms.values()).filter((r) => r.projectId === projectId);
  }

  public reset(): void {
    this.rooms.clear();
    this.assets.clear();
  }
}

export const roomAndAssetHandover = new RoomAndAssetHandoverService();
