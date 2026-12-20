import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, RefreshCw, Search } from 'lucide-react';
import { appConfig } from '../../config/env';
import { ITEM_CATEGORIES } from '../../constants/itemCatalog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { pickupService } from '../../services/pickupService';
import { ItemCategory, PickupAssignment, PickupStatus, UrgencyLevel } from '../../types';
import { formatDeadline } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { ClaimPickupModal } from '../../components/modals/ClaimPickupModal';
import { Modal } from '../../components/modals/Modal';

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  [UrgencyLevel.CRITICAL]: 0,
  [UrgencyLevel.HIGH]: 1,
  [UrgencyLevel.MEDIUM]: 2,
  [UrgencyLevel.NORMAL]: 3,
};

export function AvailablePickupsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [pickups, setPickups] = useState<PickupAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>('All');
  const [urgencyFilter, setUrgencyFilter] = useState<'All' | UrgencyLevel>('All');
  const [sortBy, setSortBy] = useState<'urgency' | 'deadline' | 'distance'>('urgency');

  const [detailTarget, setDetailTarget] = useState<PickupAssignment | null>(null);
  const [claimTarget, setClaimTarget] = useState<PickupAssignment | null>(null);

  const loadPickups = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await pickupService.listPickups();
      setPickups(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load available pickups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPickups();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pickups
      .filter((p) => p.status === PickupStatus.AVAILABLE)
      .filter((p) => {
        if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
        if (urgencyFilter !== 'All' && p.urgency !== urgencyFilter) return false;
        if (!q) return true;
        return (
          p.id.toLowerCase().includes(q) ||
          p.itemName.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.collectionCentreName.toLowerCase().includes(q) ||
          p.shelterName.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'urgency') return URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency];
        if (sortBy === 'distance') return a.estimatedDistanceKm - b.estimatedDistanceKm;
        return a.pickupDeadline.localeCompare(b.pickupDeadline);
      });
  }, [pickups, search, categoryFilter, urgencyFilter, sortBy]);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#263D32]">Available pickups</h1>
          <p className="mt-1 text-sm text-[#5F645E]">
            Claiming sends an authenticated request to the backend. Atomic duplicate-claim
            protection is enforced server-side via DynamoDB conditional writes.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={loadPickups}
        >
          Refresh list
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 border border-[#E7E5DF] bg-[#FCFBF7] p-4 rounded-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737871]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pickup ID, item, centre, or shelter…"
            aria-label="Search available pickups"
            className="min-h-[38px] w-full rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] pl-9 pr-3 text-sm focus:border-[#263D32] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | ItemCategory)}
            className="min-h-[36px] rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-2.5 text-xs"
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
            className="min-h-[36px] rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-2.5 text-xs"
          >
            <option value="All">All urgencies</option>
            <option value={UrgencyLevel.CRITICAL}>Critical</option>
            <option value={UrgencyLevel.HIGH}>High</option>
            <option value={UrgencyLevel.MEDIUM}>Medium</option>
            <option value={UrgencyLevel.NORMAL}>Normal</option>
          </select>

          <select
            aria-label="Sort pickups"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'urgency' | 'deadline' | 'distance')}
            className="min-h-[36px] rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-2.5 text-xs"
          >
            <option value="urgency">Sort: Urgency</option>
            <option value="deadline">Sort: Deadline</option>
            <option value="distance">Sort: Distance</option>
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadPickups} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No open pickups match your filters"
          description="All current assignments may have been claimed or filtered out. Refresh to check for new routes."
          actionLabel="Refresh list"
          onAction={loadPickups}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((p) => (
            <article
              key={p.id}
              className="flex flex-col justify-between border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm sm:p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#5F645E]">
                    <span className="font-mono font-medium text-[#263D32]">{p.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.category}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText value={p.status} />
                  </div>
                  <StatusText value={p.urgency} />
                </div>

                <h2 className="mt-3 font-editorial text-2xl text-[#263D32]">
                  {p.quantity} {p.unit} · {p.itemName}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#4D524C]">
                  <MapPin className="h-3.5 w-3.5 text-[#718B73]" aria-hidden="true" />
                  <span>{p.location}</span>
                  <span className="text-[#C3C0B7]" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{p.estimatedDistanceKm} km</span>
                </p>

                <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E7E5DF] pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[#737871]">Collection centre</dt>
                    <dd className="mt-0.5 font-medium text-[#292D29]">{p.collectionCentreName}</dd>
                    <dd className="text-[#5F645E]">{p.collectionAddress}</dd>
                  </div>
                  <div>
                    <dt className="text-[#737871]">Destination shelter</dt>
                    <dd className="mt-0.5 font-medium text-[#292D29]">{p.shelterName}</dd>
                    <dd className="text-[#5F645E]">{p.shelterAddress}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E5DF] pt-4">
                <p className="font-mono text-xs text-[#5F645E] tabular-nums">
                  Deadline: {formatDeadline(p.pickupDeadline)}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDetailTarget(p)}
                  >
                    View details
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setClaimTarget(p)}
                  >
                    Claim pickup
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Details Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget ? `Pickup details · ${detailTarget.id}` : 'Pickup details'}
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="divide-y divide-[#E7E5DF] border border-[#E7E5DF] rounded-sm">
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Items</span>
                <span className="font-mono font-medium text-[#263D32] tabular-nums">
                  {detailTarget.quantity} {detailTarget.unit} · {detailTarget.itemName}
                </span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Category</span>
                <span className="text-[#292D29]">{detailTarget.category}</span>
              </div>
              {detailTarget.size && (
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <span className="text-[#5F645E]">Size</span>
                  <span className="text-[#292D29]">{detailTarget.size}</span>
                </div>
              )}
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Urgency</span>
                <StatusText value={detailTarget.urgency} />
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Pickup deadline</span>
                <span className="font-mono text-xs tabular-nums">
                  {formatDeadline(detailTarget.pickupDeadline)}
                </span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-[#5F645E]">Estimated distance</span>
                <span className="font-mono text-xs tabular-nums">
                  {detailTarget.estimatedDistanceKm} km
                </span>
              </div>
            </div>
            {detailTarget.notes && (
              <div className="bg-[#F6F2E9]/70 p-3.5 rounded-sm">
                <p className="text-xs font-medium text-[#292D29]">Pickup instructions</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5F645E]">
                  {detailTarget.notes}
                </p>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-1">
              <Button variant="secondary" onClick={() => setDetailTarget(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const target = detailTarget;
                  setDetailTarget(null);
                  setClaimTarget(target);
                }}
              >
                Claim pickup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ClaimPickupModal
        pickup={claimTarget}
        volunteer={user}
        open={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        onRefreshNeeded={loadPickups}
        onClaimSuccess={(claimed) => {
          showToast(
            appConfig.isMockData ? 'Claimed locally (Demo Mode)' : 'Pickup claimed',
            `${claimed.id} is now in your Active Deliveries queue.`,
            'success',
          );
          loadPickups();
        }}
      />
    </div>
  );
}
