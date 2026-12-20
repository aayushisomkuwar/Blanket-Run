import { appConfig } from '../config/env';
import { isSameNormalizedItem } from '../constants/itemCatalog';
import { mockStore, simulateLatency } from '../mock/store';
import {
  AllocationOverview,
  AllocationSuggestion,
  FulfilmentStatus,
  PickupStatus,
  StockStatus,
  UnmatchedRequestNotice,
  UrgencyLevel,
} from '../types';
import { apiRequest, normalizeHttpError } from './api';

const URGENCY_WEIGHT: Record<UrgencyLevel, number> = {
  [UrgencyLevel.CRITICAL]: 0,
  [UrgencyLevel.HIGH]: 1,
  [UrgencyLevel.MEDIUM]: 2,
  [UrgencyLevel.NORMAL]: 3,
};

/**
 * Matches available inventory against open shelter requirements using BOTH:
 * 1. Normalized item identifier (`itemKey` = normalizedName::normalizedUnit)
 * 2. Exact unit compatibility — incompatible units are NEVER matched automatically.
 *
 * Production execution MUST happen in AWS Lambda + DynamoDB transactions (Members 2 & 3).
 */
export const allocationService = {
  async getOverview(): Promise<AllocationOverview> {
    if (appConfig.isMockData) {
      await simulateLatency();
      const openRequests = [...mockStore.shelterRequests]
        .filter((r) => r.remainingQuantity > 0)
        .sort((a, b) => URGENCY_WEIGHT[a.urgency] - URGENCY_WEIGHT[b.urgency]);

      const suggestions: AllocationSuggestion[] = [];
      const unmatched: UnmatchedRequestNotice[] = [];

      for (const req of openRequests) {
        // Strict match on itemKey (normalized item name AND exact unit)
        const exactMatches = mockStore.inventory
          .filter((inv) => inv.itemKey === req.itemKey && inv.remainingQuantity > 0)
          .sort((a, b) => b.remainingQuantity - a.remainingQuantity);

        if (exactMatches.length > 0) {
          const candidate = exactMatches[0];
          const suggested = Math.min(req.remainingQuantity, candidate.remainingQuantity);
          suggestions.push({
            id: `SUG-${req.id}-${candidate.id}`,
            requestId: req.id,
            shelterId: req.shelterId,
            shelterName: req.shelterName,
            itemKey: req.itemKey,
            itemName: req.itemName,
            category: req.category,
            unit: req.unit,
            quantityRequired: req.quantityRequired,
            quantityAlreadyAllocated: req.quantityAllocated,
            remainingShelterNeed: req.remainingQuantity,
            urgency: req.urgency,
            sourceInventoryId: candidate.id,
            sourceCentreName: candidate.centreName,
            availableMatchingStock: candidate.remainingQuantity,
            suggestedAllocation: suggested,
            remainingCentreInventory: candidate.remainingQuantity - suggested,
            matchScoreNote:
              suggested >= req.remainingQuantity
                ? 'Covers full remaining need'
                : `Covers ${suggested} of ${req.remainingQuantity} ${req.unit}`,
          });
          continue;
        }

        // Check if same item name exists with an incompatible unit
        const sameNameDiffUnit = mockStore.inventory.filter(
          (inv) =>
            inv.remainingQuantity > 0 &&
            isSameNormalizedItem(inv.itemName, req.itemName) &&
            inv.unit.toLowerCase() !== req.unit.toLowerCase(),
        );

        if (sameNameDiffUnit.length > 0) {
          unmatched.push({
            requestId: req.id,
            shelterName: req.shelterName,
            itemName: req.itemName,
            category: req.category,
            remainingShelterNeed: req.remainingQuantity,
            unit: req.unit,
            urgency: req.urgency,
            reason: 'unit_mismatch',
            conflictingUnits: Array.from(new Set(sameNameDiffUnit.map((i) => i.unit))),
          });
        } else {
          unmatched.push({
            requestId: req.id,
            shelterName: req.shelterName,
            itemName: req.itemName,
            category: req.category,
            remainingShelterNeed: req.remainingQuantity,
            unit: req.unit,
            urgency: req.urgency,
            reason: 'no_matching_item',
          });
        }
      }

      return { suggestions, unmatched };
    }

    return apiRequest<AllocationOverview>('/allocations/suggestions');
  },

  async executeAllocation(suggestion: AllocationSuggestion): Promise<void> {
    if (appConfig.isMockData) {
      await simulateLatency(360);
      const invIdx = mockStore.inventory.findIndex(
        (i) => i.id === suggestion.sourceInventoryId,
      );
      const reqIdx = mockStore.shelterRequests.findIndex(
        (r) => r.id === suggestion.requestId,
      );

      if (invIdx === -1 || reqIdx === -1) {
        throw normalizeHttpError(404, 'Matching inventory or request no longer exists.');
      }

      const inv = mockStore.inventory[invIdx];
      const req = mockStore.shelterRequests[reqIdx];

      // Guard against mismatched item keys or incompatible units
      if (inv.itemKey !== req.itemKey) {
        throw normalizeHttpError(
          409,
          `Cannot match ${inv.itemName} (${inv.unit}) with ${req.itemName} (${req.unit}). Items and units must match exactly.`,
        );
      }

      const qty = Math.min(
        suggestion.suggestedAllocation,
        inv.remainingQuantity,
        req.remainingQuantity,
      );

      if (qty <= 0) {
        throw normalizeHttpError(409, 'Available stock changed. Please refresh allocations.');
      }

      const nextAllocatedInv = inv.allocatedQuantity + qty;
      const nextRemainingInv = inv.quantity - nextAllocatedInv;
      mockStore.inventory[invIdx] = {
        ...inv,
        allocatedQuantity: nextAllocatedInv,
        remainingQuantity: nextRemainingInv,
        status:
          nextRemainingInv === 0
            ? StockStatus.FULLY_ALLOCATED
            : StockStatus.PARTIALLY_ALLOCATED,
      };

      const nextAllocatedReq = req.quantityAllocated + qty;
      const nextRemainingReq = Math.max(0, req.quantityRequired - nextAllocatedReq);
      mockStore.shelterRequests[reqIdx] = {
        ...req,
        quantityAllocated: nextAllocatedReq,
        remainingQuantity: nextRemainingReq,
        fulfilmentStatus:
          nextRemainingReq === 0
            ? FulfilmentStatus.FULFILLED
            : FulfilmentStatus.PARTIALLY_FULFILLED,
      };

      const nextPickupId = `PKP-${402 + mockStore.pickups.length}`;
      mockStore.pickups = [
        {
          id: nextPickupId,
          inventoryId: inv.id,
          requestId: req.id,
          collectionCentreId: inv.centreId,
          collectionCentreName: inv.centreName,
          collectionAddress: `${inv.centreName}, Pune`,
          shelterId: req.shelterId,
          shelterName: req.shelterName,
          shelterAddress: req.location,
          location: `${inv.centreName.split(' ')[0]} → ${req.location.split(',')[0]}`,
          itemKey: req.itemKey,
          itemName: req.itemName,
          category: req.category,
          quantity: qty,
          unit: req.unit,
          size: req.size || inv.size,
          urgency: req.urgency,
          pickupDeadline: `${req.requiredDate}T18:00:00`,
          status: PickupStatus.AVAILABLE,
          estimatedDistanceKm: 7.5,
          notes: `Created from allocation of ${inv.id} to ${req.id} (Demo Mode).`,
        },
        ...mockStore.pickups,
      ];
      return;
    }

    await apiRequest('/allocations', {
      method: 'POST',
      body: {
        requestId: suggestion.requestId,
        inventoryId: suggestion.sourceInventoryId,
        itemKey: suggestion.itemKey,
        unit: suggestion.unit,
        quantity: suggestion.suggestedAllocation,
      },
    });
  },
};
