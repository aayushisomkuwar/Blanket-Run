import { appConfig } from '../config/env';
import { buildAnalyticsFromRecords } from '../mock/analytics';
import { mockStore, simulateLatency } from '../mock/store';
import { AnalyticsData, DashboardNotification, PickupStatus, UserRole } from '../types';
import { apiRequest } from './api';

export interface RoleDashboardStats {
  cards: { label: string; value: number; subtitle: string }[];
  dataSource: 'demo' | 'aws';
}

/**
 * Provisional AWS API contract:
 * - GET /dashboard/stats
 * - GET /analytics/impact
 * - GET /notifications
 */
export const analyticsService = {
  async getImpactAnalytics(): Promise<AnalyticsData> {
    if (appConfig.isMockData) {
      await simulateLatency(220);
      return buildAnalyticsFromRecords(
        mockStore.inventory,
        mockStore.shelterRequests,
        mockStore.pickups,
        mockStore.deliveries,
        'demo',
      );
    }
    return apiRequest<AnalyticsData>('/analytics/impact');
  },

  async getRoleDashboardStats(role: UserRole): Promise<RoleDashboardStats> {
    if (appConfig.isMockData) {
      await simulateLatency(160);
      const totalBatches = mockStore.inventory.length;
      const totalCategories = new Set(mockStore.inventory.map((i) => i.category)).size;
      const availableBatches = mockStore.inventory.filter((i) => i.remainingQuantity > 0).length;
      const allocatedUnits = mockStore.inventory.reduce(
        (acc, i) => acc + i.allocatedQuantity,
        0,
      );
      const pendingPickups = mockStore.pickups.filter(
        (p) => p.status === PickupStatus.AVAILABLE || p.status === PickupStatus.CLAIMED,
      ).length;
      const completedPickups = mockStore.pickups.filter(
        (p) => p.status === PickupStatus.CONFIRMED,
      ).length;

      if (role === UserRole.COLLECTION_CENTRE) {
        return {
          dataSource: 'demo',
          cards: [
            { label: 'Registered batches', value: totalBatches, subtitle: 'All donation types' },
            { label: 'Active categories', value: totalCategories, subtitle: 'Including custom items' },
            { label: 'Available batches', value: availableBatches, subtitle: 'Units ready to allocate' },
            { label: 'Allocated units', value: allocatedUnits, subtitle: 'Assigned to shelters' },
            { label: 'Pending pickups', value: pendingPickups, subtitle: 'Awaiting collection' },
            { label: 'Completed pickups', value: completedPickups, subtitle: 'Receipt confirmed' },
          ],
        };
      }

      if (role === UserRole.SHELTER) {
        const totalReqs = mockStore.shelterRequests.length;
        const fulfilledReqs = mockStore.shelterRequests.filter(
          (r) => r.fulfilmentStatus === 'Fulfilled',
        ).length;
        const pendingReqs = mockStore.shelterRequests.filter(
          (r) => r.fulfilmentStatus === 'Pending' || r.fulfilmentStatus === 'Partially Fulfilled',
        ).length;
        const incoming = mockStore.deliveries.filter(
          (d) => d.currentStage !== 'Receipt Confirmed',
        ).length;
        return {
          dataSource: 'demo',
          cards: [
            { label: 'Total requirements', value: totalReqs, subtitle: 'All item categories' },
            { label: 'Fulfilled requirements', value: fulfilledReqs, subtitle: 'Completed requests' },
            { label: 'Pending requirements', value: pendingReqs, subtitle: 'Still needing stock' },
            { label: 'Incoming deliveries', value: incoming, subtitle: 'On route or awaiting sign-off' },
          ],
        };
      }

      const availablePickups = mockStore.pickups.filter(
        (p) => p.status === PickupStatus.AVAILABLE,
      ).length;
      const myClaimed = mockStore.pickups.filter(
        (p) => p.claimedById === 'usr-vl-001' && p.status !== PickupStatus.CONFIRMED,
      ).length;
      const activeDeliveries = mockStore.deliveries.filter(
        (d) => d.currentStage !== 'Receipt Confirmed',
      ).length;
      const completedDeliveries = mockStore.deliveries.filter(
        (d) => d.currentStage === 'Receipt Confirmed',
      ).length;

      return {
        dataSource: 'demo',
        cards: [
          { label: 'Available pickups', value: availablePickups, subtitle: 'Open to claim' },
          { label: 'My claimed pickups', value: myClaimed, subtitle: 'Currently assigned' },
          { label: 'Active deliveries', value: activeDeliveries, subtitle: 'In progress' },
          { label: 'Completed deliveries', value: completedDeliveries, subtitle: 'Receipt confirmed' },
        ],
      };
    }

    return apiRequest<RoleDashboardStats>('/dashboard/stats');
  },

  async listNotifications(role: UserRole): Promise<DashboardNotification[]> {
    if (appConfig.isMockData) {
      // Never return fake mock alerts as live notifications
      return [];
    }
    return apiRequest<DashboardNotification[]>(`/notifications?role=${encodeURIComponent(role)}`);
  },

  markAllNotificationsRead(role: UserRole): void {
    mockStore.notifications = mockStore.notifications.map((n) =>
      n.roleTargets.includes(role) ? { ...n, read: true } : n,
    );
  },
};
