/**
 * Stores & Immutable Stock Ledger Service (Phase 4)
 * Manages multi-store inventory, immutable stock movements, adjustments, and reorder alerts.
 */

export interface StockItem {
  id: string;
  propertyId: string;
  sku: string;
  name: string;
  category: 'FOOD_BEVERAGE' | 'HOUSEKEEPING_LINEN' | 'GUEST_AMENITIES' | 'CLEANING_CHEMICALS' | 'MAINTENANCE_PARTS' | 'STATIONERY';
  unitOfMeasure: string;
  currentStock: number;
  reorderLevel: number;
  unitCostCents: number;
}

export interface StockMovement {
  id: string;
  itemId: string;
  storeId: string;
  movementType: 'RECEIPT' | 'ISSUE' | 'TRANSFER' | 'ADJUSTMENT' | 'WASTE';
  quantity: number;
  unitCostCents: number;
  balanceAfter: number;
  referenceDocument?: string;
  idempotencyKey: string;
  performedByStaffId: string;
  createdAt: string;
}

export class StoresInventoryService {
  private static itemsStore: Map<string, StockItem> = new Map();
  private static movementsStore: Map<string, StockMovement> = new Map();
  private static idempotencyRegistry: Map<string, string> = new Map(); // idempotencyKey -> movementId

  /**
   * Registers a new stock item.
   */
  static registerItem(item: StockItem): StockItem {
    this.itemsStore.set(item.id, { ...item });
    return item;
  }

  /**
   * Records an immutable stock movement and updates the item balance atomically.
   */
  static postMovement(params: {
    itemId: string;
    storeId: string;
    movementType: StockMovement['movementType'];
    quantity: number; // positive for receipt, positive for issue (deducted based on type)
    unitCostCents?: number;
    referenceDocument?: string;
    idempotencyKey: string;
    performedByStaffId: string;
    allowNegativeStock?: boolean;
    managerOverrideStaffId?: string;
  }): { movement: StockMovement; updatedItem: StockItem; isIdempotentReplay: boolean } {
    // 1. Idempotency Check
    if (this.idempotencyRegistry.has(params.idempotencyKey)) {
      const existingId = this.idempotencyRegistry.get(params.idempotencyKey)!;
      const existingMovement = this.movementsStore.get(existingId)!;
      const item = this.itemsStore.get(params.itemId)!;
      return { movement: existingMovement, updatedItem: item, isIdempotentReplay: true };
    }

    const item = this.itemsStore.get(params.itemId);
    if (!item) throw new Error(`Stock item ${params.itemId} not found.`);

    if (params.quantity <= 0) {
      throw new Error('Movement quantity must be greater than zero.');
    }

    let delta = 0;
    if (params.movementType === 'RECEIPT') {
      delta = params.quantity;
    } else if (params.movementType === 'ISSUE' || params.movementType === 'WASTE') {
      if (item.currentStock < params.quantity && !params.allowNegativeStock) {
        throw new Error(`Insufficient stock for item ${item.name} (SKU: ${item.sku}). Available: ${item.currentStock}, Requested: ${params.quantity}.`);
      }
      delta = -params.quantity;
    } else if (params.movementType === 'ADJUSTMENT') {
      delta = params.quantity; // Can be positive or negative based on physical count variance
    }

    const balanceAfter = item.currentStock + delta;
    const unitCost = params.unitCostCents ?? item.unitCostCents;

    const movementId = `mvt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const movement: StockMovement = {
      id: movementId,
      itemId: item.id,
      storeId: params.storeId,
      movementType: params.movementType,
      quantity: params.quantity,
      unitCostCents: unitCost,
      balanceAfter,
      referenceDocument: params.referenceDocument,
      idempotencyKey: params.idempotencyKey,
      performedByStaffId: params.performedByStaffId,
      createdAt: new Date().toISOString(),
    };

    // Update derived item balance
    item.currentStock = balanceAfter;
    this.itemsStore.set(item.id, item);
    this.movementsStore.set(movementId, movement);
    this.idempotencyRegistry.set(params.idempotencyKey, movementId);

    return { movement, updatedItem: item, isIdempotentReplay: false };
  }

  /**
   * Retrieves stock items running below their configured reorder level.
   */
  static getReorderAlerts(propertyId: string): StockItem[] {
    return Array.from(this.itemsStore.values()).filter(
      (i) => i.propertyId === propertyId && i.currentStock <= i.reorderLevel
    );
  }

  /**
   * Retrieves stock item by ID.
   */
  static getItem(itemId: string): StockItem | undefined {
    return this.itemsStore.get(itemId);
  }

  /**
   * Retrieves current stock balance for an item.
   */
  static getStockBalance(itemId: string): number {
    return this.itemsStore.get(itemId)?.currentStock ?? 0;
  }

  /**
   * Resets in-memory stores for testing.
   */
  static reset(): void {
    this.itemsStore.clear();
    this.movementsStore.clear();
    this.idempotencyRegistry.clear();
  }
}
