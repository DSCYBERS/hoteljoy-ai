// AI HOTEL OS - PHASE 5
// Group Sales, RFP & Room Blocks Service
// Interacts with canonical room inventory and cut-off dates

export interface GroupBlock {
  id: string;
  organization_id: string;
  property_id: string;
  group_name: string;
  contact_name: string;
  contact_email: string;
  room_category_id: string;
  rooms_allocated: number;
  rooms_picked_up: number;
  negotiated_rate: number; // minor units per night
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  cutoff_date: string; // YYYY-MM-DD (after which unsold rooms release)
  status: 'PROPOSAL' | 'CONTRACTED' | 'RELEASED' | 'CANCELLED';
  created_at: string;
  updated_at: string;
}

export class GroupSalesService {
  private static blocks = new Map<string, GroupBlock>();

  public static createBlock(params: {
    organizationId: string;
    propertyId: string;
    groupName: string;
    contactName: string;
    contactEmail: string;
    roomCategoryId: string;
    roomsAllocated: number;
    negotiatedRate: number;
    startDate: string;
    endDate: string;
    cutoffDate: string;
  }): GroupBlock {
    const id = `grp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const block: GroupBlock = {
      id,
      organization_id: params.organizationId,
      property_id: params.propertyId,
      group_name: params.groupName,
      contact_name: params.contactName,
      contact_email: params.contactEmail,
      room_category_id: params.roomCategoryId,
      rooms_allocated: params.roomsAllocated,
      rooms_picked_up: 0,
      negotiated_rate: params.negotiatedRate,
      start_date: params.startDate,
      end_date: params.endDate,
      cutoff_date: params.cutoffDate,
      status: 'CONTRACTED',
      created_at: now,
      updated_at: now,
    };
    this.blocks.set(id, block);
    return block;
  }

  public static pickupRoom(blockId: string): boolean {
    const block = this.blocks.get(blockId);
    if (!block || block.status !== 'CONTRACTED') return false;

    // Check cutoff date
    const today = new Date().toISOString().split('T')[0];
    if (today > block.cutoff_date) {
      this.releaseUnsoldRooms(blockId);
      return false;
    }

    if (block.rooms_picked_up >= block.rooms_allocated) {
      return false; // all allocated rooms picked up
    }

    block.rooms_picked_up += 1;
    block.updated_at = new Date().toISOString();
    return true;
  }

  public static releaseUnsoldRooms(blockId: string): { releasedCount: number; status: string } {
    const block = this.blocks.get(blockId);
    if (!block) throw new Error('Group block not found');

    const unsold = Math.max(0, block.rooms_allocated - block.rooms_picked_up);
    block.status = 'RELEASED';
    block.updated_at = new Date().toISOString();

    return {
      releasedCount: unsold,
      status: 'RELEASED',
    };
  }

  public static getBlock(id: string): GroupBlock | undefined {
    return this.blocks.get(id);
  }

  public static listBlocks(propertyId: string): GroupBlock[] {
    return Array.from(this.blocks.values()).filter(b => b.property_id === propertyId);
  }

  public static clear(): void {
    this.blocks.clear();
  }
}
