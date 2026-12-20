import { appConfig } from '../config/env';
import { mockStore, simulateLatency } from '../mock/store';
import {
  ApiError,
  DELIVERY_STAGES_ORDER,
  DeliveryRecord,
  DeliveryStage,
  PickupStatus,
  UserProfile,
} from '../types';
import { apiRequest, normalizeHttpError } from './api';

const STAGE_TO_PICKUP_STATUS: Record<DeliveryStage, PickupStatus> = {
  [DeliveryStage.PICKUP_CLAIMED]: PickupStatus.CLAIMED,
  [DeliveryStage.ITEMS_COLLECTED]: PickupStatus.COLLECTED,
  [DeliveryStage.IN_TRANSIT]: PickupStatus.IN_TRANSIT,
  [DeliveryStage.DELIVERED]: PickupStatus.DELIVERED,
  [DeliveryStage.RECEIPT_CONFIRMED]: PickupStatus.CONFIRMED,
};

/**
 * Provisional AWS API contract:
 * - GET /deliveries/my
 * - PATCH /deliveries/{id}/status
 * - POST /deliveries/{id}/confirm-receipt
 */
export const deliveryService = {
  async listDeliveries(): Promise<DeliveryRecord[]> {
    if (appConfig.isMockData) {
      await simulateLatency();
      return structuredClone(mockStore.deliveries);
    }
    return apiRequest<DeliveryRecord[]>('/deliveries/my');
  },

  async updateDeliveryStage(
    deliveryId: string,
    nextStage: DeliveryStage,
    actor: UserProfile,
    note?: string,
  ): Promise<DeliveryRecord> {
    if (nextStage === DeliveryStage.RECEIPT_CONFIRMED) {
      throw new ApiError(
        'Receipt confirmation must be performed by an authorized shelter manager.',
        403,
        'FORBIDDEN',
      );
    }

    if (appConfig.isMockData) {
      await simulateLatency(320);
      const idx = mockStore.deliveries.findIndex((d) => d.id === deliveryId);
      if (idx === -1) {
        throw normalizeHttpError(404, 'Delivery record not found.');
      }

      const existing = mockStore.deliveries[idx];
      const nextOrderIdx = DELIVERY_STAGES_ORDER.indexOf(nextStage);
      const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);

      const updatedTimeline = existing.timeline.map((event) => {
        const eventOrderIdx = DELIVERY_STAGES_ORDER.indexOf(event.stage);
        if (eventOrderIdx <= nextOrderIdx && !event.timestamp) {
          return {
            ...event,
            timestamp: nowStr,
            actor: actor.fullName,
            note: note?.trim() || event.note || `Updated to ${event.stage}`,
          };
        }
        return event;
      });

      const updated: DeliveryRecord = {
        ...existing,
        currentStage: nextStage,
        estimatedArrival:
          nextStage === DeliveryStage.DELIVERED
            ? 'Delivered — awaiting receipt'
            : nextStage === DeliveryStage.IN_TRANSIT
              ? 'Est. 35 mins'
              : 'Pickup confirmed',
        timeline: updatedTimeline,
      };
      mockStore.deliveries[idx] = updated;

      const pickupIdx = mockStore.pickups.findIndex((p) => p.id === existing.pickupId);
      if (pickupIdx !== -1) {
        mockStore.pickups[pickupIdx] = {
          ...mockStore.pickups[pickupIdx],
          status: STAGE_TO_PICKUP_STATUS[nextStage],
        };
      }

      return structuredClone(updated);
    }

    return apiRequest<DeliveryRecord>(`/deliveries/${deliveryId}/status`, {
      method: 'PATCH',
      body: { stage: nextStage, note },
    });
  },

  async confirmReceipt(
    deliveryId: string,
    shelterUser: UserProfile,
    receiptNotes?: string,
  ): Promise<DeliveryRecord> {
    if (appConfig.isMockData) {
      await simulateLatency(360);
      const idx = mockStore.deliveries.findIndex((d) => d.id === deliveryId);
      if (idx === -1) {
        throw normalizeHttpError(404, 'Delivery record not found.');
      }

      const existing = mockStore.deliveries[idx];
      if (existing.currentStage === DeliveryStage.RECEIPT_CONFIRMED) {
        throw normalizeHttpError(409, 'Receipt for this delivery has already been confirmed.');
      }

      const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const updatedTimeline = existing.timeline.map((event) =>
        event.stage === DeliveryStage.RECEIPT_CONFIRMED
          ? {
              ...event,
              timestamp: nowStr,
              actor: shelterUser.fullName,
              note: receiptNotes?.trim() || 'Items counted and received in good condition.',
            }
          : event.timestamp
            ? event
            : { ...event, timestamp: nowStr, actor: existing.volunteerName },
      );

      const updated: DeliveryRecord = {
        ...existing,
        currentStage: DeliveryStage.RECEIPT_CONFIRMED,
        estimatedArrival: 'Completed',
        receiptConfirmedBy: shelterUser.fullName,
        receiptConfirmedAt: nowStr,
        receiptNotes: receiptNotes?.trim() || 'Items counted and verified at shelter.',
        timeline: updatedTimeline,
      };
      mockStore.deliveries[idx] = updated;

      const pickupIdx = mockStore.pickups.findIndex((p) => p.id === existing.pickupId);
      if (pickupIdx !== -1) {
        mockStore.pickups[pickupIdx] = {
          ...mockStore.pickups[pickupIdx],
          status: PickupStatus.CONFIRMED,
        };
      }

      return structuredClone(updated);
    }

    return apiRequest<DeliveryRecord>(`/deliveries/${deliveryId}/confirm-receipt`, {
      method: 'POST',
      body: { notes: receiptNotes },
    });
  },
};
