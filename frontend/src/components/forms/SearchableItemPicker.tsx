import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Search } from 'lucide-react';
import {
  DONATION_CATALOG,
  ITEM_CATEGORIES,
  normalizeItemName,
} from '../../constants/itemCatalog';
import { ItemCategory } from '../../types';
import { classNames } from '../../utils/format';

export interface SelectedCatalogValue {
  itemName: string;
  category: ItemCategory;
  defaultUnit?: string;
  isCustomItem: boolean;
}

interface SearchableItemPickerProps {
  category: ItemCategory;
  itemName: string;
  isCustomItem: boolean;
  onCategoryChange: (category: ItemCategory) => void;
  onItemSelect: (value: SelectedCatalogValue) => void;
  error?: string;
}

/**
 * Reusable searchable donation item selector supporting all 6 categories
 * plus unrestricted custom item entry under any category or "Other".
 */
export function SearchableItemPicker({
  category,
  itemName,
  isCustomItem,
  onCategoryChange,
  onItemSelect,
  error,
}: SearchableItemPickerProps) {
  const [query, setQuery] = useState(itemName);
  const [open, setOpen] = useState(false);
  const [manualCustomMode, setManualCustomMode] = useState(
    isCustomItem || category === ItemCategory.OTHER,
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DONATION_CATALOG.filter((item) => {
      const catMatch =
        category === ItemCategory.OTHER ? true : item.category === category;
      if (!q) return catMatch;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.aliases?.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [category, query]);

  const exactMatch = useMemo(() => {
    const qNorm = normalizeItemName(query);
    if (!qNorm) return null;
    return DONATION_CATALOG.find((i) => normalizeItemName(i.name) === qNorm) || null;
  }, [query]);

  const handleChooseCatalog = (item: {
    name: string;
    category: ItemCategory;
    defaultUnit: string;
  }) => {
    setQuery(item.name);
    setManualCustomMode(false);
    setOpen(false);
    onCategoryChange(item.category);
    onItemSelect({
      itemName: item.name,
      category: item.category,
      defaultUnit: item.defaultUnit,
      isCustomItem: false,
    });
  };

  const handleChooseCustom = (customName: string) => {
    const trimmed = customName.trim();
    setQuery(trimmed);
    setManualCustomMode(true);
    setOpen(false);
    onItemSelect({
      itemName: trimmed,
      category,
      isCustomItem: true,
    });
  };

  return (
    <div className="space-y-4" ref={containerRef}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="donation-category-select"
            className="mb-1.5 block text-xs font-medium text-[#292D29]"
          >
            Category<span className="ml-0.5 text-[#9B2C2C]">*</span>
          </label>
          <select
            id="donation-category-select"
            value={category}
            onChange={(e) => {
              const nextCat = e.target.value as ItemCategory;
              onCategoryChange(nextCat);
              if (nextCat === ItemCategory.OTHER) {
                setManualCustomMode(true);
                onItemSelect({
                  itemName: itemName || query,
                  category: nextCat,
                  isCustomItem: true,
                });
              } else {
                setManualCustomMode(false);
                if (!itemName) setQuery('');
              }
            }}
            className="min-h-[42px] w-full rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-3 py-2 text-sm text-[#292D29] focus:border-[#263D32] focus:outline-none"
          >
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="donation-item-search"
              className="block text-xs font-medium text-[#292D29]"
            >
              Item name<span className="ml-0.5 text-[#9B2C2C]">*</span>
            </label>
            <button
              type="button"
              onClick={() => {
                const nextCustom = !manualCustomMode;
                setManualCustomMode(nextCustom);
                setOpen(!nextCustom);
                if (nextCustom) {
                  onItemSelect({
                    itemName: query.trim(),
                    category,
                    isCustomItem: true,
                  });
                }
              }}
              className="text-[11px] font-medium text-[#263D32] hover:underline cursor-pointer"
            >
              {manualCustomMode ? 'Choose from catalog' : 'Other / custom item'}
            </button>
          </div>

          {manualCustomMode ? (
            <input
              id="donation-item-search"
              type="text"
              required
              value={itemName}
              onChange={(e) => {
                setQuery(e.target.value);
                onItemSelect({
                  itemName: e.target.value,
                  category,
                  isCustomItem: true,
                });
              }}
              placeholder="Enter any custom item name (e.g. Solar lanterns)"
              className={classNames(
                'min-h-[42px] w-full rounded-sm border bg-[#FCFBF7] px-3 py-2 text-sm text-[#292D29] placeholder:text-[#8A8E88] focus:border-[#263D32] focus:outline-none',
                error ? 'border-[#9B2C2C]' : 'border-[#D5D2C9]',
              )}
            />
          ) : (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737871]" />
              <input
                id="donation-item-search"
                type="text"
                role="combobox"
                aria-expanded={open}
                aria-autocomplete="list"
                autoComplete="off"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  setOpen(true);
                  const matched = DONATION_CATALOG.find(
                    (i) => normalizeItemName(i.name) === normalizeItemName(val),
                  );
                  onItemSelect({
                    itemName: val,
                    category: matched ? matched.category : category,
                    defaultUnit: matched?.defaultUnit,
                    isCustomItem: !matched && Boolean(val.trim()),
                  });
                }}
                placeholder="Search items or type custom…"
                className={classNames(
                  'min-h-[42px] w-full rounded-sm border bg-[#FCFBF7] pl-9 pr-8 py-2 text-sm text-[#292D29] placeholder:text-[#8A8E88] focus:border-[#263D32] focus:outline-none',
                  error ? 'border-[#9B2C2C]' : 'border-[#D5D2C9]',
                )}
              />
              <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-2.5 text-[#5F645E]"
                aria-label="Toggle item suggestions"
              >
                <ChevronDown className="h-4 w-4" />
              </button>

              {open && (
                <div
                  role="listbox"
                  className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] py-1 shadow-md"
                >
                  {filteredItems.map((item) => (
                    <button
                      key={`${item.category}-${item.name}`}
                      type="button"
                      role="option"
                      aria-selected={normalizeItemName(itemName) === normalizeItemName(item.name)}
                      onClick={() => handleChooseCatalog(item)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-[#F6F2E9] cursor-pointer"
                    >
                      <span className="font-medium text-[#292D29]">{item.name}</span>
                      <span className="text-[11px] text-[#737871]">
                        {item.category} · {item.defaultUnit}
                      </span>
                    </button>
                  ))}

                  {query.trim() && !exactMatch && (
                    <button
                      type="button"
                      onClick={() => handleChooseCustom(query)}
                      className="flex w-full items-center gap-2 border-t border-[#E7E5DF] px-3 py-2.5 text-left text-xs font-medium text-[#263D32] hover:bg-[#F6F2E9] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span>Use custom item: &ldquo;{query.trim()}&rdquo;</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleChooseCustom(query.trim())}
                    className="flex w-full items-center gap-2 border-t border-[#E7E5DF] px-3 py-2 text-left text-xs text-[#5F645E] hover:bg-[#F6F2E9] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>Other / Custom Item</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {error && <p className="mt-1 text-xs text-[#9B2C2C]">{error}</p>}
          {!error && isCustomItem && itemName.trim() && (
            <p className="mt-1 text-[11px] text-[#5F645E]">
              Custom item — will match requests using the same name and unit.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
