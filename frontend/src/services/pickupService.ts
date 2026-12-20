import { appConfig } from '../config/env';
import { mockStore, simulateLatency } from '../mock/store';
import {
  ApiError,
  ClaimSimulationMode,
  DeliveryRecord,
  DeliveryStage,
  PickupAssignment,
  PickupStatus,
  UserProfile,
} from '../types';
import { apiRequest, normalizeHttpError } from './api';

/**
 * Provisional AWS API contract:
 * - GET /pickups
 * - POST /pickups/{id}/claim
 *
 * CRITICAL SECURITY & CONCURRENCY NOTE:
 * Duplicate-claim prevention MUST be enforced atomically in Member 2 & Member 3's
 * AWS backend using DynamoDB conditional writes (e.g. ConditionExpression: status = :available).
 * The frontend solely presents the result of the authoritative backend response.
 */
export const pickupService = {
  async listPickups(): Promise<PickupAssignment[]> {
    if (appConfig.isMockData) {
      await simulateLatency();
      return structuredClone(mockStore.pickups);
    }
    return apiRequest<PickupAssignment[]>('/pickups');
  },

  async claimPickup(
    pickupId: string,
    volunteer: UserProfile,
    simulationMode: ClaimSimulationMode = 'normal',
  ): Promise<{ pickup: PickupAssignment; delivery: DeliveryRecord }> {
    if (appConfig.isMockData) {
      await simulateLatency(520);

      // Explicit hackathon demo hooks to inspect every required HTTP error state
      if (simulationMode === 'conflict_409') {
        const target = mockStore.pickups.find((p) => p.id === pickupId);
        if (target && target.status === PickupStatus.AVAILABLE) {
          target.status = PickupStatus.CLAIMED;
          target.claimedById = 'usr-vl-other';
          target.claimedByName = 'Another Volunteer';
        }
        throw normalizeHttpError(
          409,
          'This pickup has already been claimed by another volunteer.',
        );
      }
      if (simulationMode === 'unauthorized_401') {
        throw normalizeHttpError(401, 'Your session has expired. Please sign in again.');
      }
      if (simulationMode === 'forbidden_403') {
        throw normalizeHttpError(403, 'Only authorized volunteers can claim pickups.');
      }
      if (simulationMode === 'not_found_404') {
        throw normalizeHttpError(404, 'This pickup is no longer available.');
      }
      if (simulationMode === 'server_500') {
        throw normalizeHttpError(500, 'Unable to process claim right now. Please try again.');
      }
      if (simulationMode === 'network_error') {
        throw new ApiError(
          'Network error while contacting the pickup service. Please retry.',
          0,
          'NETWORK_ERROR',
        );
      }

      const idx = mockStore.pickups.findIndex((p) => p.id === pickupId);
      if (idx === -1) {
        throw normalizeHttpError(404, 'This pickup is no longer available.');
      }

      const existing = mockStore.pickups[idx];
      if (existing.status !== PickupStatus.AVAILABLE) {
        throw normalizeHttpError(
          409,
          'This pickup has already been claimed by another volunteer.',
        );
      }

      const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const updatedPickup: PickupAssignment = {
        ...existing,
        status: PickupStatus.CLAIMED,
        claimedById: volunteer.id,
        claimedByName: volunteer.fullName,
      };
      mockStore.pickups[idx] = updatedPickup;

      const newDelivery: DeliveryRecord = {
        id: `DEL-${905 + mockStore.deliveries.length}`,
        pickupId: existing.id,
        collectionCentreName: existing.collectionCentreName,
        collectionAddress: existing.collectionAddress,
        shelterId: existing.shelterId,
        shelterName: existing.shelterName,
        shelterAddress: existing.shelterAddress,
        volunteerId: volunteer.id,
        volunteerName: volunteer.fullName,
        volunteerPhone: volunteer.contactNumber,
        itemKey: existing.itemKey,
        itemName: existing.itemName,
        category: existing.category,
        quantity: existing.quantity,
        unit: existing.unit,
        size: existing.size,
        currentStage: DeliveryStage.PICKUP_CLAIMED,
        estimatedArrival: 'Pending pickup',
        timeline: [
          {
            stage: DeliveryStage.PICKUP_CLAIMED,
            timestamp: nowStr,
            actor: volunteer.fullName,
            note: `Claimed assignment ${existing.id}`,
          },
          { stage: DeliveryStage.ITEMS_COLLECTED, timestamp: null },
          { stage: DeliveryStage.IN_TRANSIT, timestamp: null },
          { stage: DeliveryStage.DELIVERED, timestamp: null },
          { stage: DeliveryStage.RECEIPT_CONFIRMED, timestamp: null },
        ],
      };

      mockStore.deliveries = [newDelivery, ...mockStore.deliveries];
      return {
        pickup: structuredClone(updatedPickup),
        delivery: structuredClone(newDelivery),
      };
    }

    return apiRequest<{ pickup: PickupAssignment; delivery: DeliveryRecord }>(
      `/pickups/${pickupId}/claim`,
      {
        method: 'POST',
      },
    );
  },
};
