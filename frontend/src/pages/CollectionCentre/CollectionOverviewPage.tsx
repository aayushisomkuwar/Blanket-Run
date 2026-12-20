import React, { useEffect, useMemo, useState } from 'react';
import { RoleStatsStrip } from '../../components/dashboard/RoleStatsStrip';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Plus } from 'lucide-react';
import { appConfig } from '../../config/env';
import { EDITORIAL_IMAGES } from '../../constants/images';
import { CATEGORY_COLORS } from '../../constants/itemCatalog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { allocationService } from '../../services/allocationService';
import { inventoryService } from '../../services/inventoryService';
import { pickupService } from '../../services/pickupService';
import {
  AllocationSuggestion,
  InventoryItem,
  ItemCategory,
  PickupAssignment,
  PickupStatus,
  UnmatchedRequestNotice,
  UserRole,
} from '../../types';
import { formatDeadline } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SafeImage } from '../../components/common/SafeImage';
import { SkeletonBlock } from '../../components/common/Skeleton';
import { StatusText } from '../../components/common/StatusText';
import {
  InventoryFormModal,
  InventoryFormValues,
} from '../../components/dashboard/InventoryFormModal';
import { RouteSchematic } from '../../components/dashboard/RouteSchematic';
import { ConfirmModal } from '../../components/modals/ConfirmModal';

export function CollectionOverviewPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [suggestions, setSuggestions] = useState<AllocationSuggestion[]>([]);
  const [unmatched, setUnmatched] = useState<UnmatchedRequestNotice[]>([]);
  const [pickups, setPickups] = useState<PickupAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [allocTarget, setAllocTarget] = useState<AllocationSuggestion | null>(null);
  const [allocating, setAllocating] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [inv, allocOverview, pks] = await Promise.all([
        inventoryService.listInventory(),
        allocationService.getOverview(),
        pickupService.listPickups(),
      ]);
      setInventory(inv);
      setSuggestions(allocOverview.suggestions);
      setUnmatched(allocOverview.unmatched);
      setPickups(pks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Resource Hub.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const categoryStockSummary = useMemo(() => {
    const map = new Map<
      ItemCategory,
      { batches: number; totalUnits: number; allocatedUnits: number; availableUnits: number }
    >();
    for (const item of inventory) {
      const prev = map.get(item.category) || {
        batches: 0,
        totalUnits: 0,
        allocatedUnits: 0,
        availableUnits: 0,
      };
      map.set(item.category, {
        batches: prev.batches + 1,
        totalUnits: prev.totalUnits + item.quantity,
        allocatedUnits: prev.allocatedUnits + item.allocatedQuantity,
        availableUnits: prev.availableUnits + item.remainingQuantity,
      });
    }
    return Array.from(map.entries()).sort((a, b) => b[1].totalUnits - a[1].totalUnits);
  }, [inventory]);

  const totalUnits = useMemo(
    () => inventory.reduce((sum, i) => sum + i.quantity, 0),
    [inventory],
  );
  const totalAllocated = useMemo(
    () => inventory.reduce((sum, i) => sum + i.allocatedQuantity, 0),
    [inventory],
  );
  const availableBatches = useMemo(
    () => inventory.filter((i) => i.remainingQuantity > 0).length,
    [inventory],
  );
  const preparedDispatch = useMemo(
    () => pickups.filter((p) => p.status !== PickupStatus.CONFIRMED),
    [pickups],
  );

  const handleAddDonation = async (values: InventoryFormValues) => {
    if (!user) return;
    await inventoryService.createDonation({
      ...values,
      centreId: user.id,
      centreName: user.organizationName || user.fullName,
    });
    showToast(
      appConfig.isMockData ? 'Registered locally (Demo Mode)' : 'Donation registered',
      `${values.quantity} ${values.unit} · ${values.itemName}`,
      'success',
    );
    await loadData();
  };

  const handleConfirmAllocation = async () => {
    if (!allocTarget) return;
    setAllocating(true);
    try {
      await allocationService.executeAllocation(allocTarget);
      showToast(
        appConfig.isMockData ? 'Allocated locally (Demo Mode)' : 'Allocation confirmed',
        `${allocTarget.suggestedAllocation} ${allocTarget.unit} · ${allocTarget.itemName} queued for ${allocTarget.shelterName}`,
        'success',
      );
      setAllocTarget(null);
      await loadData();
    } catch (err) {
      showToast(
        'Allocation failed',
        err instanceof Error ? err.message : 'Please retry after refreshing stock.',
        'error',
      );
    } finally {
      setAllocating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Studio Header */}
      <header className="border-b border-[#D5D2C9] pb-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-medium text-[#718B73]">
              Resource Hub · {user?.organizationName || 'Collection centre'}
            </p>
            <h1 className="mt-2 font-editorial text-3xl text-[#263D32] sm:text-4xl">
              {suggestions.length > 0
                ? `${suggestions.length} shelter ${suggestions.length === 1 ? 'request is' : 'requests are'} ready to match.`
                : 'Inventory & outbound dispatch studio.'}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5F645E]">
              <span>
                <span className="font-mono text-sm font-medium text-[#263D32] tabular-nums">
                  {inventory.length}
                </span>{' '}
                batches on hand ({availableBatches} open)
              </span>
              <span aria-hidden="true" className="text-[#C3C0B7]">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#263D32] tabular-nums">
                  {totalUnits - totalAllocated}
                </span>{' '}
                units available
              </span>
              <span aria-hidden="true" className="text-[#C3C0B7]">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#718B73] tabular-nums">
                  {totalAllocated}
                </span>{' '}
                units allocated
              </span>
              <span aria-hidden="true" className="text-[#C3C0B7]">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#B26E2D] tabular-nums">
                  {preparedDispatch.length}
                </span>{' '}
                outbound handovers
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Button
              size="lg"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setDonationModalOpen(true)}
            >
              Register donation
            </Button>
            <Link
              to="/centre/inventory"
              className="inline-flex min-h-[46px] items-center rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-4 py-2 text-sm font-medium text-[#292D29] transition-colors hover:border-[#263D32] whitespace-nowrap"
            >
              Open full inventory
            </Link>
          </div>
        </div>
      </header>

      <RoleStatsStrip role={UserRole.COLLECTION_CENTRE} paused={loading} />

      {loading ? (
        <div className="space-y-6">
          <SkeletonBlock className="h-28 w-full" />
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
            <SkeletonBlock className="h-80 lg:col-span-7" />
            <SkeletonBlock className="h-80 lg:col-span-5" />
          </div>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          {/* Interactive Stock by Category Band (replaces generic 6-card KPI grid) */}
          <section
            aria-label="Stock by category"
            className="border border-[#E7E5DF] bg-[#FCFBF7] p-6 rounded-sm"
          >
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-editorial text-xl text-[#263D32]">Stock by category</h2>
              <p className="text-xs text-[#5F645E]">
                Select any category to inspect its batches in Inventory
              </p>
            </div>

            {categoryStockSummary.length === 0 ? (
              <p className="text-sm text-[#5F645E]">
                No inventory logged yet. Register your first donation batch to visualize stock.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {categoryStockSummary.map(([category, stats]) => {
                  const allocatedPct =
                    stats.totalUnits > 0
                      ? Math.round((stats.allocatedUnits / stats.totalUnits) * 100)
                      : 0;
                  const shareColor = CATEGORY_COLORS[category] || '#263D32';
                  return (
                    <Link
                      key={category}
                      to={`/centre/inventory?category=${encodeURIComponent(category)}`}
                      className="group block border-t-2 border-[#E7E5DF] pt-3 transition-colors hover:border-[#263D32]"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-medium text-[#292D29] group-hover:text-[#263D32]">
                          {category}
                        </p>
                        <span className="font-mono text-xs text-[#5F645E] tabular-nums">
                          {stats.batches} {stats.batches === 1 ? 'batch' : 'batches'}
                        </span>
                      </div>
                      <p className="mt-1.5 font-mono text-xl font-medium text-[#263D32] tabular-nums">
                        {stats.availableUnits}{' '}
                        <span className="text-xs font-normal text-[#737871]">
                          available / {stats.totalUnits}
                        </span>
                      </p>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E7E5DF]">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${Math.max(allocatedPct, stats.availableUnits > 0 ? 12 : 0)}%`,
                            backgroundColor: shareColor,
                          }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* LEFT: Actionable Allocations & Unmatched Shelter Demand */}
            <section aria-label="Suggested shelter allocations" className="lg:col-span-7 space-y-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-editorial text-2xl text-[#263D32]">Suggested allocations</h2>
                <Link
                  to="/centre/allocations"
                  className="text-xs font-medium text-[#263D32] hover:underline whitespace-nowrap"
                >
                  Open full matcher
                </Link>
              </div>

              {suggestions.length === 0 ? (
                <EmptyState
                  title="No direct matches ready"
                  description="Either shelter requests are matched or incoming stock does not yet match open items and units."
                  actionLabel="Register donation"
                  onAction={() => setDonationModalOpen(true)}
                />
              ) : (
                <div className="space-y-3.5">
                  {suggestions.map((sug) => {
                    const fillPct = Math.min(
                      100,
                      Math.round(
                        ((sug.quantityAlreadyAllocated + sug.suggestedAllocation) /
                          sug.quantityRequired) *
                          100,
                      ),
                    );
                    return (
                      <article
                        key={sug.id}
                        className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm transition-colors hover:border-[#718B73]"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F645E]">
                              <StatusText value={sug.urgency} />
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[#263D32]">{sug.requestId}</span>
                              <span aria-hidden="true">·</span>
                              <span>{sug.category}</span>
                            </div>
                            <h3 className="mt-1.5 font-editorial text-xl text-[#263D32]">
                              {sug.suggestedAllocation} {sug.unit} · {sug.itemName}
                            </h3>
                          </div>

                          <Button
                            size="sm"
                            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                            onClick={() => setAllocTarget(sug)}
                          >
                            Allocate match
                          </Button>
                        </div>

                        <div className="mt-4 border-t border-[#E7E5DF] pt-3.5">
                          <RouteSchematic
                            compact
                            originName={`${sug.sourceInventoryId} · ${sug.sourceCentreName}`}
                            destinationName={sug.shelterName}
                          />
                        </div>

                        <div className="mt-3.5 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E7E5DF]">
                            <div
                              className="h-full bg-[#263D32]"
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-[#5F645E] tabular-nums">
                            {fillPct}% shelter need covered · {sug.remainingCentreInventory} {sug.unit} left
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Unmatched / Unit-mismatch awareness */}
              {unmatched.length > 0 && (
                <div className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm">
                  <p className="text-xs font-semibold text-[#292D29]">
                    Unmatched shelter demand ({unmatched.length})
                  </p>
                  <ul className="mt-3 divide-y divide-[#E7E5DF] text-xs">
                    {unmatched.map((u) => (
                      <li
                        key={u.requestId}
                        className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center"
                      >
                        <span className="text-[#292D29]">
                          <strong className="font-medium">{u.itemName}</strong> ({u.remainingShelterNeed} {u.unit}) ·{' '}
                          <span className="text-[#5F645E]">{u.shelterName}</span>
                        </span>
                        {u.reason === 'unit_mismatch' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-[#9B2C2C]">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Unit mismatch ({u.conflictingUnits?.join(', ')})
                          </span>
                        ) : (
                          <span className="text-[#737871]">No matching batch yet</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* RIGHT: Prepared Bundles & Outbound Dispatch Queue */}
            <aside aria-label="Outbound dispatch and handovers" className="lg:col-span-5">
              <div className="overflow-hidden rounded-sm border border-[#E7E5DF] bg-[#FCFBF7]">
                <div className="relative h-36 w-full bg-[#263D32]">
                  <SafeImage
                    src={EDITORIAL_IMAGES.collectionCentre}
                    alt="Organized wooden shelving with folded blankets and coats inside a collection hub"
                    fallbackTitle="Prepared bundles & dispatch"
                    className="h-full w-full object-cover object-left"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#192820]/85 via-[#192820]/35 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-[#FCFBF7]">
                    <p className="text-[11px] font-medium text-[#D99A61]">Dispatch desk</p>
                    <h2 className="font-editorial text-xl">Prepared bundles & handovers</h2>
                  </div>
                </div>

                <div className="divide-y divide-[#E7E5DF]">
                  {preparedDispatch.length === 0 ? (
                    <div className="px-5 py-8 text-center">
                      <p className="font-editorial text-lg text-[#263D32]">Dispatch bay clear</p>
                      <p className="mt-1 text-xs text-[#5F645E]">
                        Allocated bundles waiting for volunteer pickup appear here.
                      </p>
                    </div>
                  ) : (
                    preparedDispatch.map((p) => (
                      <article key={p.id} className="p-5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-[#263D32]">{p.id}</span>
                          <StatusText value={p.status} />
                        </div>
                        <h3 className="mt-1.5 font-editorial text-lg text-[#263D32]">
                          {p.quantity} {p.unit} · {p.itemName}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#5F645E]">
                          To {p.shelterName} · {p.claimedByName ? `Driver: ${p.claimedByName}` : 'Awaiting volunteer'}
                        </p>
                        <p className="mt-1.5 font-mono text-[11px] text-[#737871] tabular-nums">
                          Due {formatDeadline(p.pickupDeadline)}
                        </p>
                      </article>
                    ))
                  )}
                </div>

                <div className="border-t border-[#E7E5DF] bg-[#F6F2E9]/50 px-5 py-3">
                  <Link
                    to="/centre/pickups"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#263D32] hover:underline"
                  >
                    View all dispatch logs <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </>
      )}

      <InventoryFormModal
        open={donationModalOpen}
        onClose={() => setDonationModalOpen(false)}
        onSubmit={handleAddDonation}
      />

      <ConfirmModal
        open={Boolean(allocTarget)}
        onClose={() => setAllocTarget(null)}
        onConfirm={handleConfirmAllocation}
        loading={allocating}
        title={appConfig.isMockData ? 'Confirm allocation (Demo Mode)' : 'Confirm allocation'}
        description={
          allocTarget
            ? `Assign ${allocTarget.suggestedAllocation} ${allocTarget.unit} of ${allocTarget.itemName} from batch ${allocTarget.sourceInventoryId} to ${allocTarget.shelterName} (${allocTarget.requestId})? ${
                appConfig.isMockData
                  ? 'This updates local Demo Mode state only.'
                  : 'A pickup assignment will be queued on AWS.'
              }`
            : ''
        }
        confirmLabel="Confirm allocation"
      />
    </div>
  );
}
