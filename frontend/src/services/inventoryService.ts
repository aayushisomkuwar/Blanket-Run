import { appConfig } from '../config/env';
import { buildItemKey } from '../constants/itemCatalog';
import { mockStore, simulateLatency } from '../mock/store';
import {
  ApiError,
  InventoryItem,
  ItemCategory,
  ItemCondition,
  StockStatus,
} from '../types';
import { apiRequest } from './api';

export interface CreateInventoryInput {
  itemName: string;
  isCustomItem?: boolean;
  category: ItemCategory;
  quantity: number;
  unit: string;
  condition?: ItemCondition;
  description?: string;
  size?: string;
  expiryDate?: string;
  dateAdded: string;
  notes?: string;
  centreId: string;
  centreName: string;
}

export interface UpdateInventoryInput {
  itemName?: string;
  isCustomItem?: boolean;
  category?: ItemCategory;
  quantity?: number;
  unit?: string;
  condition?: ItemCondition;
  description?: string;
  size?: string;
  expiryDate?: string;
  dateAdded?: string;
  notes?: string;
}

function computeStockStatus(quantity: number, allocated: number): StockStatus {
  if (allocated <= 0) return StockStatus.AVAILABLE;
  if (allocated >= quantity) return StockStatus.FULLY_ALLOCATED;
  return StockStatus.PARTIALLY_ALLOCATED;
}

/**
 * Provisional AWS API contract:
 * - GET /inventory
 * - POST /inventory
 * - PATCH /inventory/{id}
 */
export const inventoryService = {
  async listInventory(): Promise<InventoryItem[]> {
    if (appConfig.isMockData) {
      await simulateLatency();
      return structuredClone(mockStore.inventory);
    }
    return apiRequest<InventoryItem[]>('/inventory');
  },

  async createDonation(input: CreateInventoryInput): Promise<InventoryItem> {
    const cleanName = input.itemName.trim();
    const cleanUnit = input.unit.trim().toLowerCase();
    const itemKey = buildItemKey(cleanName, cleanUnit);

    if (appConfig.isMockData) {
      await simulateLatency(280);
      const nextNum = 2619 + mockStore.inventory.length;
      const newItem: InventoryItem = {
        id: `DON-${nextNum}`,
        centreId: input.centreId,
        centreName: input.centreName,
        itemKey,
        itemName: cleanName,
        isCustomItem: input.isCustomItem,
        category: input.category,
        quantity: input.quantity,
        unit: cleanUnit,
        condition: input.condition,
        description: input.description?.trim() || undefined,
        size: input.size?.trim() || undefined,
        expiryDate: input.expiryDate || undefined,
        dateAdded: input.dateAdded,
        allocatedQuantity: 0,
        remainingQuantity: input.quantity,
        status: StockStatus.AVAILABLE,
        notes: input.notes?.trim() || undefined,
      };
      mockStore.inventory = [newItem, ...mockStore.inventory];
      return structuredClone(newItem);
    }

    // The backend works out centreId, centreName and itemKey itself from the signed-in user,
    // so those are deliberately not sent (a client must never choose its own identity).
    const { centreId: _centreId, centreName: _centreName, ...fields } = input;
    return apiRequest<InventoryItem>('/inventory', {
      method: 'POST',
      body: { ...fields, itemName: cleanName, unit: cleanUnit },
    });
  },

  async updateDonation(id: string, input: UpdateInventoryInput): Promise<InventoryItem> {
    if (appConfig.isMockData) {
      await simulateLatency(240);
      const idx = mockStore.inventory.findIndex((item) => item.id === id);
      if (idx === -1) {
        throw new ApiError('Inventory batch not found.', 404, 'NOT_FOUND');
      }
      const existing = mockStore.inventory[idx];
      const nextQuantity = input.quantity ?? existing.quantity;
      if (nextQuantity < existing.allocatedQuantity) {
        throw new ApiError(
          `Quantity cannot be lower than already allocated stock (${existing.allocatedQuantity} ${existing.unit}).`,
          400,
          'VALIDATION_ERROR',
        );
      }
      const nextName = input.itemName?.trim() || existing.itemName;
      const nextUnit = input.unit?.trim().toLowerCase() || existing.unit;
      const updated: InventoryItem = {
        ...existing,
        ...input,
        itemName: nextName,
        unit: nextUnit,
        itemKey: buildItemKey(nextName, nextUnit),
        quantity: nextQuantity,
        remainingQuantity: nextQuantity - existing.allocatedQuantity,
        status: computeStockStatus(nextQuantity, existing.allocatedQuantity),
        description: input.description?.trim() || undefined,
        size: input.size?.trim() || undefined,
        expiryDate: input.expiryDate || undefined,
        notes: input.notes?.trim() || undefined,
      };
      mockStore.inventory[idx] = updated;
      return structuredClone(updated);
    }

    return apiRequest<InventoryItem>(`/inventory/${id}`, {
      method: 'PATCH',
      body: input,
    });
  },
};
