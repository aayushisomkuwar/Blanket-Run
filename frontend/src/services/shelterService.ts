import { appConfig } from '../config/env';
import { buildItemKey } from '../constants/itemCatalog';
import { mockStore, simulateLatency } from '../mock/store';
import {
  ApiError,
  FulfilmentStatus,
  ItemCategory,
  ShelterRequest,
  UrgencyLevel,
} from '../types';
import { apiRequest } from './api';

export interface CreateShelterRequestInput {
  shelterId: string;
  shelterName: string;
  itemName: string;
  isCustomItem?: boolean;
  category: ItemCategory;
  quantityRequired: number;
  unit: string;
  urgency: UrgencyLevel;
  requiredDate: string;
  location: string;
  specifications?: string;
  size?: string;
  notes?: string;
}

export interface UpdateShelterRequestInput {
  itemName?: string;
  category?: ItemCategory;
  urgency?: UrgencyLevel;
  quantityRequired?: number;
  unit?: string;
  requiredDate?: string;
  location?: string;
  specifications?: string;
  size?: string;
  notes?: string;
}

/**
 * Provisional AWS API contract:
 * - GET /shelters/requests
 * - POST /shelters/requests
 * - PATCH /shelters/requests/{id}
 */
export const shelterService = {
  async listRequests(): Promise<ShelterRequest[]> {
    if (appConfig.isMockData) {
      await simulateLatency();
      return structuredClone(mockStore.shelterRequests);
    }
    return apiRequest<ShelterRequest[]>('/shelters/requests');
  },

  async createRequest(input: CreateShelterRequestInput): Promise<ShelterRequest> {
    const cleanName = input.itemName.trim();
    const cleanUnit = input.unit.trim().toLowerCase();
    const itemKey = buildItemKey(cleanName, cleanUnit);

    if (appConfig.isMockData) {
      await simulateLatency(260);
      const nextNum = 889 + mockStore.shelterRequests.length;
      const newReq: ShelterRequest = {
        id: `REQ-${nextNum}`,
        shelterId: input.shelterId,
        shelterName: input.shelterName,
        itemKey,
        itemName: cleanName,
        isCustomItem: input.isCustomItem,
        category: input.category,
        quantityRequired: input.quantityRequired,
        unit: cleanUnit,
        quantityAllocated: 0,
        remainingQuantity: input.quantityRequired,
        urgency: input.urgency,
        requiredDate: input.requiredDate,
        requestDate: new Date().toISOString().slice(0, 10),
        location: input.location,
        specifications: input.specifications?.trim() || undefined,
        size: input.size?.trim() || undefined,
        fulfilmentStatus: FulfilmentStatus.PENDING,
        notes: input.notes?.trim() || undefined,
      };
      mockStore.shelterRequests = [newReq, ...mockStore.shelterRequests];
      return structuredClone(newReq);
    }

    // The backend works out shelterId, shelterName and itemKey itself from the signed-in user.
    const { shelterId: _shelterId, shelterName: _shelterName, ...fields } = input;
    return apiRequest<ShelterRequest>('/shelters/requests', {
      method: 'POST',
      body: { ...fields, itemName: cleanName, unit: cleanUnit },
    });
  },

  async updateRequest(
    id: string,
    input: UpdateShelterRequestInput,
  ): Promise<ShelterRequest> {
    if (appConfig.isMockData) {
      await simulateLatency(220);
      const idx = mockStore.shelterRequests.findIndex((r) => r.id === id);
      if (idx === -1) {
        throw new ApiError('Shelter request not found.', 404, 'NOT_FOUND');
      }
      const existing = mockStore.shelterRequests[idx];
      const nextQty = input.quantityRequired ?? existing.quantityRequired;
      const nextName = input.itemName?.trim() || existing.itemName;
      const nextUnit = input.unit?.trim().toLowerCase() || existing.unit;
      const updated: ShelterRequest = {
        ...existing,
        ...input,
        itemName: nextName,
        unit: nextUnit,
        itemKey: buildItemKey(nextName, nextUnit),
        quantityRequired: nextQty,
        remainingQuantity: Math.max(0, nextQty - existing.quantityAllocated),
        specifications: input.specifications?.trim() || undefined,
        size: input.size?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
      };
      mockStore.shelterRequests[idx] = updated;
      return structuredClone(updated);
    }

    return apiRequest<ShelterRequest>(`/shelters/requests/${id}`, {
      method: 'PATCH',
      body: input,
    });
  },
};
