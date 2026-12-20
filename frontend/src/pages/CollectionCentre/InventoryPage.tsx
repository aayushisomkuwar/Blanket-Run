import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Eye, Pencil, Plus, Search } from 'lucide-react';
import { appConfig } from '../../config/env';
import { ITEM_CATEGORIES } from '../../constants/itemCatalog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { inventoryService } from '../../services/inventoryService';
import { InventoryItem, ItemCategory, StockStatus } from '../../types';
import { formatDate } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import {
  InventoryFormModal,
  InventoryFormValues,
} from '../../components/dashboard/InventoryFormModal';
import { Modal } from '../../components/modals/Modal';

export function InventoryPage({ defaultOpenAdd = false }: { defaultOpenAdd?: boolean }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initialCat = searchParams.get('category');
  const validInitialCat =
    initialCat && ITEM_CATEGORIES.includes(initialCat as ItemCategory)
      ? (initialCat as ItemCategory)
      : 'All';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>(validInitialCat);
  const [statusFilter, setStatusFilter] = useState<'All' | StockStatus>('All');
  const [sortBy, setSortBy] = useState<'date' | 'remaining'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [detailItem, setDetailItem] = useState<InventoryItem | null>(null);

  const loadInventory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await inventoryService.listInventory();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  useEffect(() => {
    if (defaultOpenAdd) {
      setEditingItem(null);
      setFormOpen(true);
    }
  }, [defaultOpenAdd]);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && ITEM_CATEGORIES.includes(paramCat as ItemCategory)) {
      setCategoryFilter(paramCat as ItemCategory);
    } else if (!paramCat) {
      setCategoryFilter('All');
    }
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
        if (statusFilter !== 'All' && item.status !== statusFilter) return false;
        if (!q) return true;
        return (
          item.id.toLowerCase().includes(q) ||
          item.itemName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.condition || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          item.centreName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const cmp =
          sortBy === 'date'
            ? a.dateAdded.localeCompare(b.dateAdded)
            : a.remainingQuantity - b.remainingQuantity;
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [items, search, categoryFilter, statusFilter, sortBy, sortDir]);

  const toggleSort = (field: 'date' | 'remaining') => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleSave = async (values: InventoryFormValues) => {
    if (!user) return;
    if (editingItem) {
      await inventoryService.updateDonation(editingItem.id, values);
      showToast(
        appConfig.isMockData ? 'Updated locally (Demo Mode)' : 'Batch updated',
        `${editingItem.id} · ${values.quantity} ${values.unit} of ${values.itemName}`,
        'success',
      );
    } else {
      const created = await inventoryService.createDonation({
        ...values,
        centreId: user.id,
        centreName: user.organizationName || user.fullName,
      });
      showToast(
        appConfig.isMockData ? 'Added locally (Demo Mode)' : 'Donation added',
        `Logged ${created.id} (${created.quantity} ${created.unit} · ${created.itemName})`,
        'success',
      );
    }
    setEditingItem(null);
    await loadInventory();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#263D32]">
            {defaultOpenAdd ? 'Donations intake' : 'Inventory management'}
          </h1>
          <p className="mt-1 text-sm text-[#5F645E]">
            Track all donated supplies — clothing, bedding, food, hygiene, daily necessities, and custom items.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setEditingItem(null);
            setFormOpen(true);
          }}
        >
          Add donation
        </Button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col gap-3 border border-[#E7E5DF] bg-[#FCFBF7] p-4 rounded-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737871]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, item, category, or description…"
            aria-label="Search inventory"
            className="min-h-[38px] w-full rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] pl-9 pr-3 text-sm text-[#292D29] focus:border-[#263D32] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | ItemCategory)}
            className="min-h-[36px] rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-3 text-xs text-[#292D29]"
          >
            <option value="All">All categories</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by stock status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | StockStatus)}
            className="min-h-[36px] rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-3 text-xs text-[#292D29]"
          >
            <option value="All">All statuses</option>
            <option value={StockStatus.AVAILABLE}>Available</option>
            <option value={StockStatus.PARTIALLY_ALLOCATED}>Partially Allocated</option>
            <option value={StockStatus.FULLY_ALLOCATED}>Fully Allocated</option>
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadInventory} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching donations"
          description="Try clearing your search filters or log a new batch of supplies."
          actionLabel="Add donation"
          onAction={() => {
            setEditingItem(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E5DF] bg-[#F6F2E9]/60 text-xs font-medium text-[#5F645E]">
                  <th className="px-4 py-3">Donation ID</th>
                  <th className="px-4 py-3">Item & category</th>
                  <th className="px-4 py-3">Condition / Specs</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Allocated</th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('remaining')}
                      className="inline-flex items-center gap-1 hover:text-[#263D32] cursor-pointer"
                    >
                      Remaining <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#263D32] cursor-pointer"
                    >
                      Date added <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DF]">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F6F2E9]/35">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-[#263D32]">
                      {item.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#292D29]">{item.itemName}</p>
                      <p className="text-[11px] text-[#737871]">
                        {item.category}
                        {item.isCustomItem ? ' · Custom' : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5F645E]">
                      <p>{item.condition || '—'}</p>
                      {(item.size || item.expiryDate) && (
                        <p className="text-[11px] text-[#737871]">
                          {item.size ? `Size ${item.size}` : ''}
                          {item.size && item.expiryDate ? ' · ' : ''}
                          {item.expiryDate ? `Exp ${formatDate(item.expiryDate)}` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#5F645E] tabular-nums">
                      {item.allocatedQuantity}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-[#263D32] tabular-nums">
                      {item.remainingQuantity} {item.unit}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5F645E] tabular-nums">
                      {formatDate(item.dateAdded)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText value={item.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          className="rounded-sm p-1.5 text-[#5F645E] hover:bg-[#F6F2E9] hover:text-[#263D32]"
                          aria-label={`View details for ${item.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setFormOpen(true);
                          }}
                          className="rounded-sm p-1.5 text-[#5F645E] hover:bg-[#F6F2E9] hover:text-[#263D32]"
                          aria-label={`Edit ${item.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <InventoryFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
        onSubmit={handleSave}
      />

      <Modal
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem ? `${detailItem.itemName} (${detailItem.id})` : 'Batch details'}
        subtitle={detailItem?.centreName}
      >
        {detailItem && (
          <div className="space-y-3 text-sm">
            <div className="divide-y divide-[#E7E5DF] border border-[#E7E5DF] rounded-sm">
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Category</span>
                <span className="font-medium text-[#292D29]">
                  {detailItem.category}
                  {detailItem.isCustomItem ? ' · Custom item' : ''}
                </span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Condition</span>
                <span className="text-[#292D29]">{detailItem.condition || 'Not specified'}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Total quantity</span>
                <span className="font-mono tabular-nums">
                  {detailItem.quantity} {detailItem.unit}
                </span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Allocated / remaining</span>
                <span className="font-mono tabular-nums">
                  {detailItem.allocatedQuantity} allocated · {detailItem.remainingQuantity} left
                </span>
              </div>
              {detailItem.size && (
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <span className="text-[#5F645E]">Size</span>
                  <span className="text-[#292D29]">{detailItem.size}</span>
                </div>
              )}
              {detailItem.expiryDate && (
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <span className="text-[#5F645E]">Expiry date</span>
                  <span className="font-mono tabular-nums">{formatDate(detailItem.expiryDate)}</span>
                </div>
              )}
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Date added</span>
                <span className="font-mono tabular-nums">{formatDate(detailItem.dateAdded)}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Match key</span>
                <span className="font-mono text-xs text-[#5F645E]">{detailItem.itemKey}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Status</span>
                <StatusText value={detailItem.status} />
              </div>
            </div>
            {detailItem.description && (
              <div className="bg-[#F6F2E9]/70 p-3.5 rounded-sm">
                <p className="text-xs font-medium text-[#292D29]">Description</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5F645E]">{detailItem.description}</p>
              </div>
            )}
            {detailItem.notes && (
              <div className="bg-[#F6F2E9]/70 p-3.5 rounded-sm">
                <p className="text-xs font-medium text-[#292D29]">Handling notes</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5F645E]">{detailItem.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
