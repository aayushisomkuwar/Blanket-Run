import { ItemCategory } from '../types';

export interface CatalogItemDefinition {
  name: string;
  category: ItemCategory;
  defaultUnit: string;
  suggestedSizes?: string[];
  aliases?: string[];
}

export const ITEM_CATEGORIES: ItemCategory[] = [
  ItemCategory.WINTER_CLOTHING,
  ItemCategory.BEDDING,
  ItemCategory.FOOD_ESSENTIALS,
  ItemCategory.HYGIENE_ESSENTIALS,
  ItemCategory.DAILY_ESSENTIALS,
  ItemCategory.OTHER,
];

export const CATEGORY_COLORS: Record<ItemCategory, string> = {
  [ItemCategory.WINTER_CLOTHING]: '#263D32',
  [ItemCategory.BEDDING]: '#4E6B5C',
  [ItemCategory.FOOD_ESSENTIALS]: '#D99A61',
  [ItemCategory.HYGIENE_ESSENTIALS]: '#718B73',
  [ItemCategory.DAILY_ESSENTIALS]: '#9C7B5B',
  [ItemCategory.OTHER]: '#8C918A',
};

export const DONATION_UNITS = [
  { value: 'pieces', label: 'pieces' },
  { value: 'pairs', label: 'pairs' },
  { value: 'kits', label: 'kits' },
  { value: 'packets', label: 'packets' },
  { value: 'kg', label: 'kilograms (kg)' },
  { value: 'litres', label: 'litres' },
  { value: 'boxes', label: 'boxes' },
  { value: 'sets', label: 'sets' },
] as const;

export const DONATION_CATALOG: CatalogItemDefinition[] = [
  // Winter Clothing
  { name: 'Blankets', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'pieces', aliases: ['blanket', 'woollen blanket'] },
  { name: 'Jackets', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'pieces', suggestedSizes: ['S', 'M', 'L', 'XL', 'XXL', 'Youth'] },
  { name: 'Sweaters', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'pieces', suggestedSizes: ['S', 'M', 'L', 'XL', 'Youth'] },
  { name: 'Socks', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'pairs', suggestedSizes: ['Adult Free Size', 'Youth', 'Toddler'] },
  { name: 'Thermal wear', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'sets', suggestedSizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Gloves', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'pairs', suggestedSizes: ['Adult', 'Youth'] },
  { name: 'Caps', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'pieces' },
  { name: 'Scarves', category: ItemCategory.WINTER_CLOTHING, defaultUnit: 'pieces' },

  // Bedding
  { name: 'Quilts', category: ItemCategory.BEDDING, defaultUnit: 'pieces' },
  { name: 'Bedsheets', category: ItemCategory.BEDDING, defaultUnit: 'pieces', suggestedSizes: ['Single', 'Double'] },
  { name: 'Pillows', category: ItemCategory.BEDDING, defaultUnit: 'pieces' },
  { name: 'Mattresses', category: ItemCategory.BEDDING, defaultUnit: 'pieces', suggestedSizes: ['Single', 'Folding'] },

  // Food Essentials
  { name: 'Dry ration kits', category: ItemCategory.FOOD_ESSENTIALS, defaultUnit: 'kits' },
  { name: 'Packaged food', category: ItemCategory.FOOD_ESSENTIALS, defaultUnit: 'packets' },
  { name: 'Rice & pulses', category: ItemCategory.FOOD_ESSENTIALS, defaultUnit: 'kg' },
  { name: 'Non-perishable snacks', category: ItemCategory.FOOD_ESSENTIALS, defaultUnit: 'packets' },

  // Hygiene Essentials
  { name: 'Hygiene kits', category: ItemCategory.HYGIENE_ESSENTIALS, defaultUnit: 'kits' },
  { name: 'Soap', category: ItemCategory.HYGIENE_ESSENTIALS, defaultUnit: 'pieces' },
  { name: 'Sanitary products', category: ItemCategory.HYGIENE_ESSENTIALS, defaultUnit: 'packets' },
  { name: 'Towels', category: ItemCategory.HYGIENE_ESSENTIALS, defaultUnit: 'pieces' },

  // Daily Essentials
  { name: 'Footwear', category: ItemCategory.DAILY_ESSENTIALS, defaultUnit: 'pairs', suggestedSizes: ['EU 37–39', 'EU 40–42', 'EU 43–45', 'Youth'] },
  { name: 'Bags', category: ItemCategory.DAILY_ESSENTIALS, defaultUnit: 'pieces' },
  { name: 'Water bottles', category: ItemCategory.DAILY_ESSENTIALS, defaultUnit: 'pieces' },
];

const UNSINGULARIZED_ENDINGS = new Set([
  'socks',
  'gloves',
  'shoes',
  'clothes',
  'pants',
  'trousers',
  'pulses',
  'products',
  'essentials',
  'items',
]);

/**
 * Normalizes item names so predefined and custom entries match consistently
 * (e.g. "Blanket" and "blankets" -> "blanket"; "Hygiene Kits" -> "hygiene kit").
 */
export function normalizeItemName(rawName: string): string {
  const cleaned = rawName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

  if (!cleaned) return '';

  const words = cleaned.split(' ');
  const last = words[words.length - 1];
  if (last.length > 3 && last.endsWith('s') && !last.endsWith('ss') && !UNSINGULARIZED_ENDINGS.has(last)) {
    words[words.length - 1] = last.slice(0, -1);
  }
  return words.join(' ');
}

export function normalizeUnit(rawUnit: string): string {
  return rawUnit.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Composite matching identifier enforcing BOTH item identity and compatible unit.
 * Prevents incompatible units (e.g. kg vs pieces) from ever auto-matching.
 */
export function buildItemKey(itemName: string, unit: string): string {
  return `${normalizeItemName(itemName)}::${normalizeUnit(unit)}`;
}

export function isSameNormalizedItem(nameA: string, nameB: string): boolean {
  return normalizeItemName(nameA) === normalizeItemName(nameB);
}

export function isFoodOrExpiryRelevant(category: ItemCategory): boolean {
  return (
    category === ItemCategory.FOOD_ESSENTIALS ||
    category === ItemCategory.HYGIENE_ESSENTIALS
  );
}

export function formatQuantityWithUnit(quantity: number, unit: string): string {
  return `${quantity.toLocaleString()} ${unit}`;
}
