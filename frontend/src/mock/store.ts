import { INITIAL_DELIVERIES } from '../mock/deliveries';
import { INITIAL_INVENTORY } from '../mock/inventory';
import { INITIAL_NOTIFICATIONS } from '../mock/notifications';
import { INITIAL_PICKUPS } from '../mock/pickups';
import { INITIAL_SHELTER_REQUESTS } from '../mock/shelters';
import {
  DashboardNotification,
  DeliveryRecord,
  InventoryItem,
  PickupAssignment,
  ShelterRequest,
} from '../types';

/**
 * In-memory mock store used strictly when VITE_DATA_MODE="mock".
 * Keeps edits interactive during frontend demos without creating a competing backend
 * or storing sensitive auth credentials in localStorage.
 */
class MockDataStore {
  inventory: InventoryItem[] = structuredClone(INITIAL_INVENTORY);
  shelterRequests: ShelterRequest[] = structuredClone(INITIAL_SHELTER_REQUESTS);
  pickups: PickupAssignment[] = structuredClone(INITIAL_PICKUPS);
  deliveries: DeliveryRecord[] = structuredClone(INITIAL_DELIVERIES);
  notifications: DashboardNotification[] = structuredClone(INITIAL_NOTIFICATIONS);

  reset() {
    this.inventory = structuredClone(INITIAL_INVENTORY);
    this.shelterRequests = structuredClone(INITIAL_SHELTER_REQUESTS);
    this.pickups = structuredClone(INITIAL_PICKUPS);
    this.deliveries = structuredClone(INITIAL_DELIVERIES);
    this.notifications = structuredClone(INITIAL_NOTIFICATIONS);
  }
}

export const mockStore = new MockDataStore();

export async function simulateLatency(ms = 240): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
