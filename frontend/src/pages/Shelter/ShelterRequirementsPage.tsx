import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { appConfig } from '../../config/env';
import { ITEM_CATEGORIES } from '../../constants/itemCatalog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { shelterService } from '../../services/shelterService';
import { ItemCategory, ShelterRequest, UrgencyLevel } from '../../types';
import { formatDate } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import {
  RequestFormModal,
  RequestFormValues,
} from '../../components/dashboard/RequestFormModal';

export function ShelterRequirementsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<ShelterRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>('All');
  const [urgencyFilter, setUrgencyFilter] = useState<'All' | UrgencyLevel>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const loadRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await shelterService.listRequests();
      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shelter requirements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (urgencyFilter !== 'All' && r.urgency !== urgencyFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.itemName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.specifications || '').toLowerCase().includes(q) ||
        r.shelterName.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q)
      );
    });
  }, [requests, search, categoryFilter, urgencyFilter]);

  const handleSubmitRequest = async (values: RequestFormValues) => {
    if (!user) return;
    const created = await shelterService.createRequest({
      ...values,
      shelterId: user.id,
      shelterName: user.organizationName || user.fullName,
    });
    showToast(
      appConfig.isMockData ? 'Submitted locally (Demo Mode)' : 'Requirement submitted',
      `Created ${created.id} (${created.quantityRequired} ${created.unit} · ${created.itemName})`,
      'success',
    );
    await loadRequests();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#263D32]">My requirements</h1>
          <p className="mt-1 text-sm text-[#5F645E]">
            Request winter clothing, bedding, food, hygiene, daily necessities, or custom items.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Create request
        </Button>
      </div>

      <div className="flex flex-col gap-3 border border-[#E7E5DF] bg-[#FCFBF7] p-4 rounded-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737871]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search request ID, item, category, or shelter…"
            aria-label="Search requirements"
            className="min-h-[38px] w-full rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] pl-9 pr-3 text-sm focus:border-[#263D32] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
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
            aria-label="Filter by urgency"
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value as 'All' | UrgencyLevel)}
            className="min-h-[36px] rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-3 text-xs text-[#292D29]"
          >
            <option value="All">All urgency levels</option>
            <option value={UrgencyLevel.CRITICAL}>Critical</option>
            <option value={UrgencyLevel.HIGH}>High</option>
            <option value={UrgencyLevel.MEDIUM}>Medium</option>
            <option value={UrgencyLevel.NORMAL}>Normal</option>
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadRequests} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching requirements"
          description="Submit a new supply requirement to notify local collection centres."
          actionLabel="Create request"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E5DF] bg-[#F6F2E9]/60 text-xs font-medium text-[#5F645E]">
                  <th className="px-4 py-3">Request ID</th>
                  <th className="px-4 py-3">Item & category</th>
                  <th className="px-4 py-3">Specifications</th>
                  <th className="px-4 py-3 text-right">Required</th>
                  <th className="px-4 py-3 text-right">Allocated</th>
                  <th className="px-4 py-3 text-right">Remaining</th>
                  <th className="px-4 py-3">Urgency</th>
                  <th className="px-4 py-3">Required by</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DF]">
                {filtered.map((req) => (
                  <tr key={req.id} className="hover:bg-[#F6F2E9]/35">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-[#263D32]">
                      {req.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#292D29]">{req.itemName}</p>
                      <p className="text-[11px] text-[#737871]">
                        {req.category}
                        {req.isCustomItem ? ' · Custom' : ''}
                        {req.size ? ` · Size ${req.size}` : ''}
                      </p>
                    </td>
                    <td className="max-w-[200px] px-4 py-3 text-xs text-[#5F645E]">
                      <p className="truncate" title={req.specifications || req.notes || ''}>
                        {req.specifications || req.notes || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {req.quantityRequired} {req.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#5F645E] tabular-nums">
                      {req.quantityAllocated}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-[#263D32] tabular-nums">
                      {req.remainingQuantity} {req.unit}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText value={req.urgency} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5F645E] tabular-nums">
                      {formatDate(req.requiredDate)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText value={req.fulfilmentStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <RequestFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultLocation={user?.location || 'Shivajinagar, Pune'}
        onSubmit={handleSubmitRequest}
      />
    </div>
  );
}
