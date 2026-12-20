export enum UserRole {
  COLLECTION_CENTRE = 'collection_centre',
  SHELTER = 'shelter',
  VOLUNTEER = 'volunteer',
}

export enum ItemCategory {
  WINTER_CLOTHING = 'Winter Clothing',
  BEDDING = 'Bedding',
  FOOD_ESSENTIALS = 'Food Essentials',
  HYGIENE_ESSENTIALS = 'Hygiene Essentials',
  DAILY_ESSENTIALS = 'Daily Essentials',
  OTHER = 'Other',
}

export enum ItemCondition {
  NEW = 'New',
  GENTLY_USED = 'Gently Used',
  CLEANED_READY = 'Cleaned & Ready',
  SEALED = 'Sealed / Unopened',
  NOT_APPLICABLE = 'Not Applicable',
}

export enum StockStatus {
  AVAILABLE = 'Available',
  PARTIALLY_ALLOCATED = 'Partially Allocated',
  FULLY_ALLOCATED = 'Fully Allocated',
}

export enum UrgencyLevel {
  CRITICAL = 'Critical',
  HIGH = 'High',
  MEDIUM = 'Medium',
  NORMAL = 'Normal',
}

export enum FulfilmentStatus {
  PENDING = 'Pending',
  PARTIALLY_FULFILLED = 'Partially Fulfilled',
  FULFILLED = 'Fulfilled',
  IN_TRANSIT = 'In Transit',
}

export enum PickupStatus {
  AVAILABLE = 'Available',
  CLAIMED = 'Claimed',
  COLLECTED = 'Collected',
  IN_TRANSIT = 'In Transit',
  DELIVERED = 'Delivered',
  CONFIRMED = 'Receipt Confirmed',
}

export enum DeliveryStage {
  PICKUP_CLAIMED = 'Pickup Claimed',
  ITEMS_COLLECTED = 'Items Collected',
  IN_TRANSIT = 'In Transit',
  DELIVERED = 'Delivered',
  RECEIPT_CONFIRMED = 'Receipt Confirmed',
}

export const DELIVERY_STAGES_ORDER: DeliveryStage[] = [
  DeliveryStage.PICKUP_CLAIMED,
  DeliveryStage.ITEMS_COLLECTED,
  DeliveryStage.IN_TRANSIT,
  DeliveryStage.DELIVERED,
  DeliveryStage.RECEIPT_CONFIRMED,
];

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  organizationName?: string;
  location: string;
  contactNumber: string;
  joinedDate: string;
  isDemoAccount?: boolean;
}

export interface InventoryItem {
  id: string;
  centreId: string;
  centreName: string;
  itemKey: string;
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
  allocatedQuantity: number;
  remainingQuantity: number;
  status: StockStatus;
  notes?: string;
}

export interface ShelterRequest {
  id: string;
  shelterId: string;
  shelterName: string;
  itemKey: string;
  itemName: string;
  isCustomItem?: boolean;
  category: ItemCategory;
  quantityRequired: number;
  unit: string;
  quantityAllocated: number;
  remainingQuantity: number;
  urgency: UrgencyLevel;
  requiredDate: string;
  requestDate: string;
  location: string;
  specifications?: string;
  size?: string;
  fulfilmentStatus: FulfilmentStatus;
  notes?: string;
}

export interface PickupAssignment {
  id: string;
  inventoryId: string;
  requestId: string;
  collectionCentreId: string;
  collectionCentreName: string;
  collectionAddress: string;
  shelterId: string;
  shelterName: string;
  shelterAddress: string;
  location: string;
  itemKey: string;
  itemName: string;
  category: ItemCategory;
  quantity: number;
  unit: string;
  size?: string;
  urgency: UrgencyLevel;
  pickupDeadline: string;
  status: PickupStatus;
  claimedById?: string;
  claimedByName?: string;
  estimatedDistanceKm: number;
  notes?: string;
}

export interface TimelineEvent {
  stage: DeliveryStage;
  timestamp: string | null;
  actor?: string;
  note?: string;
}

export interface DeliveryRecord {
  id: string;
  pickupId: string;
  collectionCentreName: string;
  collectionAddress: string;
  shelterId: string;
  shelterName: string;
  shelterAddress: string;
  volunteerId: string;
  volunteerName: string;
  volunteerPhone: string;
  itemKey: string;
  itemName: string;
  category: ItemCategory;
  quantity: number;
  unit: string;
  size?: string;
  currentStage: DeliveryStage;
  estimatedArrival: string;
  timeline: TimelineEvent[];
  receiptConfirmedBy?: string;
  receiptConfirmedAt?: string;
  receiptNotes?: string;
}

export interface AllocationSuggestion {
  id: string;
  requestId: string;
  shelterId: string;
  shelterName: string;
  itemKey: string;
  itemName: string;
  category: ItemCategory;
  unit: string;
  quantityRequired: number;
  quantityAlreadyAllocated: number;
  remainingShelterNeed: number;
  urgency: UrgencyLevel;
  sourceInventoryId: string;
  sourceCentreName: string;
  availableMatchingStock: number;
  suggestedAllocation: number;
  remainingCentreInventory: number;
  matchScoreNote: string;
}

export interface UnmatchedRequestNotice {
  requestId: string;
  shelterName: string;
  itemName: string;
  category: ItemCategory;
  remainingShelterNeed: number;
  unit: string;
  urgency: UrgencyLevel;
  reason: 'no_matching_item' | 'unit_mismatch';
  conflictingUnits?: string[];
}

export interface AllocationOverview {
  suggestions: AllocationSuggestion[];
  unmatched: UnmatchedRequestNotice[];
}

export interface CategoryBreakdownPoint {
  name: string;
  value: number;
  color: string;
}

export interface MonthlyActivityPoint {
  month: string;
  registered: number;
  allocated: number;
  deliveries: number;
}

export interface AnalyticsData {
  dataSource: 'demo' | 'aws';
  periodLabel: string;
  totalBatches: number;
  totalUnitsCollected: number;
  totalUnitsAllocated: number;
  distinctItemTypes: number;
  activePickups: number;
  confirmedDeliveries: number;
  sheltersWithRequests: number;
  activeCategories: number;
  monthlyTrends: MonthlyActivityPoint[];
  categoryDistribution: CategoryBreakdownPoint[];
  deliveryBreakdown: { name: string; count: number; color: string }[];
  allocationProgress: { category: string; allocated: number; remaining: number }[];
}

export interface DashboardNotification {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  read: boolean;
  roleTargets: UserRole[];
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export type ClaimSimulationMode =
  | 'normal'
  | 'conflict_409'
  | 'unauthorized_401'
  | 'forbidden_403'
  | 'not_found_404'
  | 'server_500'
  | 'network_error';
