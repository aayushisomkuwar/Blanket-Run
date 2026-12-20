import { CATEGORY_COLORS } from '../constants/itemCatalog';
import {
  AnalyticsData,
  DeliveryRecord,
  DeliveryStage,
  InventoryItem,
  ItemCategory,
  PickupAssignment,
  PickupStatus,
  ShelterRequest,
} from '../types';

/**
 * Derives honest, category-agnostic analytics directly from active records.
 * Avoids exaggerated or fabricated headline totals during Demo Mode.
 */
export function buildAnalyticsFromRecords(
  inventory: InventoryItem[],
  requests: ShelterRequest[],
  pickups: PickupAssignment[],
  deliveries: DeliveryRecord[],
  dataSource: 'demo' | 'aws',
): AnalyticsData {
  const totalUnitsCollected = inventory.reduce((sum, i) => sum + i.quantity, 0);
  const totalUnitsAllocated = inventory.reduce((sum, i) => sum + i.allocatedQuantity, 0);
  const distinctItemTypes = new Set(inventory.map((i) => i.itemKey)).size;
  const activeCategoriesSet = new Set<ItemCategory>(inventory.map((i) => i.category));
  const sheltersWithRequests = new Set(requests.map((r) => r.shelterId)).size;

  const activePickups = pickups.filter(
    (p) =>
      p.status === PickupStatus.CLAIMED ||
      p.status === PickupStatus.COLLECTED ||
      p.status === PickupStatus.IN_TRANSIT,
  ).length;
  const confirmedDeliveries = deliveries.filter(
    (d) => d.currentStage === DeliveryStage.RECEIPT_CONFIRMED,
  ).length;

  const categoryTotals = new Map<ItemCategory, number>();
  const allocationByCategory = new Map<ItemCategory, { allocated: number; remaining: number }>();

  for (const item of inventory) {
    categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0) + item.quantity);
  }

  for (const req of requests) {
    const existing = allocationByCategory.get(req.category) || { allocated: 0, remaining: 0 };
    allocationByCategory.set(req.category, {
      allocated: existing.allocated + req.quantityAllocated,
      remaining: existing.remaining + req.remainingQuantity,
    });
  }

  const categoryDistribution = Array.from(categoryTotals.entries()).map(([name, value]) => ({
    name,
    value,
    color: CATEGORY_COLORS[name] || '#8C918A',
  }));

  const allocationProgress = Array.from(allocationByCategory.entries()).map(([category, vals]) => ({
    category,
    allocated: vals.allocated,
    remaining: vals.remaining,
  }));

  const deliveryBreakdown = [
    {
      name: 'Confirmed',
      count: deliveries.filter((d) => d.currentStage === DeliveryStage.RECEIPT_CONFIRMED).length,
      color: '#263D32',
    },
    {
      name: 'Awaiting Receipt',
      count: deliveries.filter((d) => d.currentStage === DeliveryStage.DELIVERED).length,
      color: '#D99A61',
    },
    {
      name: 'In Transit',
      count: deliveries.filter(
        (d) =>
          d.currentStage === DeliveryStage.PICKUP_CLAIMED ||
          d.currentStage === DeliveryStage.ITEMS_COLLECTED ||
          d.currentStage === DeliveryStage.IN_TRANSIT,
      ).length,
      color: '#718B73',
    },
    {
      name: 'Available Pickups',
      count: pickups.filter((p) => p.status === PickupStatus.AVAILABLE).length,
      color: '#A7B1A6',
    },
  ];

  // Aggregate active dataset by month (no invented historic months with fake totals)
  const monthMap = new Map<string, { registered: number; allocated: number; deliveries: number }>();
  const toMonthLabel = (dateStr: string) => {
    const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return 'Recent';
    return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
  };

  for (const item of inventory) {
    const key = toMonthLabel(item.dateAdded);
    const prev = monthMap.get(key) || { registered: 0, allocated: 0, deliveries: 0 };
    monthMap.set(key, {
      ...prev,
      registered: prev.registered + item.quantity,
      allocated: prev.allocated + item.allocatedQuantity,
    });
  }
  for (const del of deliveries) {
    const ts = del.timeline[0]?.timestamp;
    const key = ts ? toMonthLabel(ts.split(' ')[0]) : 'Recent';
    const prev = monthMap.get(key) || { registered: 0, allocated: 0, deliveries: 0 };
    monthMap.set(key, { ...prev, deliveries: prev.deliveries + 1 });
  }

  const monthlyTrends = Array.from(monthMap.entries()).map(([month, vals]) => ({
    month,
    ...vals,
  }));

  return {
    dataSource,
    periodLabel:
      dataSource === 'aws'
        ? 'Live AWS dataset'
        : 'Demo Mode dataset (derived from active records)',
    totalBatches: inventory.length,
    totalUnitsCollected,
    totalUnitsAllocated,
    distinctItemTypes,
    activePickups,
    confirmedDeliveries,
    sheltersWithRequests,
    activeCategories: activeCategoriesSet.size,
    monthlyTrends,
    categoryDistribution,
    deliveryBreakdown,
    allocationProgress,
  };
}
