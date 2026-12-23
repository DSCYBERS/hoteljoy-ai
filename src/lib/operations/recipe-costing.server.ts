/**
 * Food Costing & Recipe Inventory Engine (Phase 4 Enterprise)
 * Tracks recipe bills of materials, portion costs, and automated stock ledger consumption on POS sales.
 */

import { StoresInventoryService } from './stores-inventory.server';

export interface RecipeIngredient {
  stockItemId: string;
  stockItemName: string;
  quantityPerPortion: number;
  unitOfMeasure: string;
  unitCostCents: number;
}

export interface RecipeDefinition {
  id: string;
  propertyId: string;
  menuItemId: string;
  name: string;
  portionsYield: number;
  ingredients: RecipeIngredient[];
  standardPortionCostCents: number;
  version: number;
}

export class RecipeCostingService {
  private static recipes: Map<string, RecipeDefinition> = new Map(); // menuItemId -> Recipe

  /**
   * Registers or updates a recipe with calculated standard portion cost.
   */
  static defineRecipe(params: {
    id?: string;
    propertyId: string;
    menuItemId: string;
    name: string;
    portionsYield: number;
    ingredients: RecipeIngredient[];
  }): RecipeDefinition {
    const totalIngredientsCost = params.ingredients.reduce(
      (sum, ing) => sum + ing.quantityPerPortion * ing.unitCostCents,
      0
    );

    const standardPortionCost = params.portionsYield > 0
      ? Math.round(totalIngredientsCost / params.portionsYield)
      : totalIngredientsCost;

    const recipe: RecipeDefinition = {
      id: params.id || `rcp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      propertyId: params.propertyId,
      menuItemId: params.menuItemId,
      name: params.name,
      portionsYield: params.portionsYield,
      ingredients: params.ingredients,
      standardPortionCostCents: standardPortionCost,
      version: 1,
    };

    this.recipes.set(params.menuItemId, recipe);
    return recipe;
  }

  /**
   * Deducts ingredients from the store stock ledger upon POS order completion.
   */
  static consumeIngredientsForOrder(params: {
    menuItemId: string;
    portionsSold: number;
    storeId: string;
    orderId: string;
    staffId: string;
  }): { consumedIngredientsCount: number; totalCostCents: number } {
    const recipe = this.recipes.get(params.menuItemId);
    if (!recipe) {
      return { consumedIngredientsCount: 0, totalCostCents: 0 }; // No recipe registered, skip consumption
    }

    let totalCost = 0;
    for (const ing of recipe.ingredients) {
      const quantityToDeduct = ing.quantityPerPortion * params.portionsSold;
      const idempotencyKey = `rcp_deduct_${params.orderId}_${ing.stockItemId}`;

      try {
        StoresInventoryService.postMovement({
          itemId: ing.stockItemId,
          storeId: params.storeId,
          movementType: 'ISSUE',
          quantity: quantityToDeduct,
          unitCostCents: ing.unitCostCents,
          referenceDocument: `POS Order #${params.orderId}`,
          idempotencyKey,
          performedByStaffId: params.staffId,
        });

        totalCost += Math.round(quantityToDeduct * ing.unitCostCents);
      } catch {
        // Continue for remaining ingredients or track variance
      }
    }

    return {
      consumedIngredientsCount: recipe.ingredients.length,
      totalCostCents: totalCost,
    };
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.recipes.clear();
  }
}
