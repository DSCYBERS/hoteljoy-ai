import crypto from 'node:crypto';

export type DealDocumentCategory =
  | 'FINANCIAL_STR_HISTORICAL'
  | 'ENVIRONMENTAL_PHASE_I'
  | 'TITLE_AND_SURVEY'
  | 'ZONING_AND_PERMITS'
  | 'PROPERTY_CONDITION_PCA'
  | 'LABOR_AND_CONTRACTS'
  | 'FRANCHISE_AND_BRAND'
  | 'LEGAL_ORGANIZATIONAL'
  | 'TAX_ASSESSMENTS';

export interface DealDocument {
  id: string;
  name: string;
  category: DealDocumentCategory;
  fileSizeBytes: number;
  fileHashSha256: string;
  version: number;
  uploadedBy: string;
  watermarkPolicy: string;
  uploadedAt: string;
}

export interface DealRoomMember {
  userId: string;
  userName: string;
  userRole: string;
  organizationName: string;
  hasSignedNda: boolean;
  ndaSignoffTimestamp: string;
  ipAddress?: string;
  expiresAt?: string;
}

export interface ConfidentialDealRoom {
  dealRoomId: string;
  dealId: string;
  dealName: string;
  targetPropertyName: string;
  roomCount: number;
  market: string;
  leadUnderwriter: string;
  ndaRequired: boolean;
  members: Map<string, DealRoomMember>;
  documents: DealDocument[];
  createdAt: string;
  updatedAt: string;
}

export class ConfidentialDealRoomService {
  private dealRooms = new Map<string, ConfidentialDealRoom>();

  public createDealRoom(params: {
    dealRoomId: string;
    dealId: string;
    dealName: string;
    targetPropertyName: string;
    roomCount: number;
    market: string;
    leadUnderwriter: string;
  }): ConfidentialDealRoom {
    const room: ConfidentialDealRoom = {
      dealRoomId: params.dealRoomId,
      dealId: params.dealId,
      dealName: params.dealName,
      targetPropertyName: params.targetPropertyName,
      roomCount: params.roomCount,
      market: params.market,
      leadUnderwriter: params.leadUnderwriter,
      ndaRequired: true,
      members: new Map(),
      documents: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.dealRooms.set(params.dealRoomId, room);
    return room;
  }

  public grantAccessWithNda(params: {
    dealRoomId: string;
    userId: string;
    userName: string;
    userRole: string;
    organizationName: string;
    ndaSignoffTimestamp: string;
    ipAddress?: string;
    expiresInDays?: number;
  }): DealRoomMember {
    const room = this.dealRooms.get(params.dealRoomId);
    if (!room) throw new Error(`Deal room ${params.dealRoomId} not found`);

    let expiresAt: string | undefined = undefined;
    if (params.expiresInDays) {
      const expDate = new Date(new Date(params.ndaSignoffTimestamp).getTime() + params.expiresInDays * 86400000);
      expiresAt = expDate.toISOString();
    }

    const member: DealRoomMember = {
      userId: params.userId,
      userName: params.userName,
      userRole: params.userRole,
      organizationName: params.organizationName,
      hasSignedNda: true,
      ndaSignoffTimestamp: params.ndaSignoffTimestamp,
      ipAddress: params.ipAddress,
      expiresAt,
    };

    room.members.set(params.userId, member);
    room.updatedAt = new Date().toISOString();
    return member;
  }

  public verifyAccess(dealRoomId: string, userId: string): boolean {
    const room = this.dealRooms.get(dealRoomId);
    if (!room) return false;

    const member = room.members.get(userId);
    if (!member || !member.hasSignedNda) return false;

    if (member.expiresAt) {
      const isExpired = new Date().getTime() > new Date(member.expiresAt).getTime();
      if (isExpired) return false;
    }

    return true;
  }

  public revokeAccess(dealRoomId: string, userId: string): void {
    const room = this.dealRooms.get(dealRoomId);
    if (room) {
      room.members.delete(userId);
      room.updatedAt = new Date().toISOString();
    }
  }

  public addDocument(params: {
    dealRoomId: string;
    name: string;
    category: DealDocumentCategory;
    fileSizeBytes: number;
    fileHashSha256: string;
    uploadedBy: string;
    watermarkPolicy?: string;
  }): DealDocument {
    const room = this.dealRooms.get(params.dealRoomId);
    if (!room) throw new Error(`Deal room ${params.dealRoomId} not found`);

    const doc: DealDocument = {
      id: `doc_${crypto.randomUUID()}`,
      name: params.name,
      category: params.category,
      fileSizeBytes: params.fileSizeBytes,
      fileHashSha256: params.fileHashSha256,
      version: 1,
      uploadedBy: params.uploadedBy,
      watermarkPolicy: params.watermarkPolicy || 'CONFIDENTIAL_APEX_INTERNAL',
      uploadedAt: new Date().toISOString(),
    };

    room.documents.push(doc);
    room.updatedAt = new Date().toISOString();
    return doc;
  }

  public getDealRoom(dealRoomId: string): ConfidentialDealRoom | undefined {
    return this.dealRooms.get(dealRoomId);
  }

  public reset(): void {
    this.dealRooms.clear();
  }

  public clearAll(): void {
    this.reset();
  }
}

export const confidentialDealRoom = new ConfidentialDealRoomService();
