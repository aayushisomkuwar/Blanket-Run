import React, { useEffect, useMemo, useState } from 'react';
import { RoleStatsStrip } from '../../components/dashboard/RoleStatsStrip';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, MapPin, Phone } from 'lucide-react';
import { appConfig } from '../../config/env';
import { EDITORIAL_IMAGES } from '../../constants/images';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { deliveryService } from '../../services/deliveryService';
import { pickupService } from '../../services/pickupService';
import {
  DeliveryRecord,
  DeliveryStage,
  PickupAssignment,
  PickupStatus,
  UrgencyLevel,
  UserRole,
} from '../../types';
import { formatDeadline } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SafeImage } from '../../components/common/SafeImage';
import { SkeletonBlock } from '../../components/common/Skeleton';
import { StatusText } from '../../components/common/StatusText';
import { DeliveryTimeline } from '../../components/dashboard/DeliveryTimeline';
import { RouteSchematic } from '../../components/dashboard/RouteSchematic';
import { ClaimPickupModal } from '../../components/modals/ClaimPickupModal';

const NEXT_STAGE_ACTION: Partial<
  Record<DeliveryStage, { next: DeliveryStage; label: string; hint: string }>
> = {
  [DeliveryStage.PICKUP_CLAIMED]: {
    next: DeliveryStage.ITEMS_COLLECTED,
    label: 'Mark items collected',
    hint: 'Confirm load at the collection centre gate',
  },
  [DeliveryStage.ITEMS_COLLECTED]: {
    next: DeliveryStage.IN_TRANSIT,
    label: 'Start transit to shelter',
    hint: 'Let shelter staff know supplies are on the way',
  },
  [DeliveryStage.IN_TRANSIT]: {
    next: DeliveryStage.DELIVERED,
    label: 'Mark delivered at shelter',
    hint: 'Hand over items to shelter intake desk',
  },
};

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  [UrgencyLevel.CRITICAL]: 0,
  [UrgencyLevel.HIGH]: 1,
  [UrgencyLevel.MEDIUM]: 2,
  [UrgencyLevel.NORMAL]: 3,
};

export function VolunteerOverviewPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [pickups, setPickups] = useState<PickupAssignment[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimTarget, setClaimTarget] = useState<PickupAssignment | null>(null);
  const [advancingId, setAdvancingId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [pks, dels] = await Promise.all([
        pickupService.listPickups(),
        deliveryService.listDeliveries(),
      ]);
      setPickups(pks);
      setDeliveries(dels);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Mission Board.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openMissions = useMemo(
    () =>
      pickups
        .filter((p) => p.status === PickupStatus.AVAILABLE)
        .sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]),
    [pickups],
  );

  const activeRun = useMemo(
    () =>
      deliveries.find(
        (d) =>
          d.currentStage !== DeliveryStage.DELIVERED &&
          d.currentStage !== DeliveryStage.RECEIPT_CONFIRMED,
      ) || null,
    [deliveries],
  );

  const awaitingConfirmation = useMemo(
    () => deliveries.filter((d) => d.currentStage === DeliveryStage.DELIVERED),
    [deliveries],
  );

  const completedCount = useMemo(
    () => deliveries.filter((d) => d.currentStage === DeliveryStage.RECEIPT_CONFIRMED).length,
    [deliveries],
  );

  const handleAdvanceDelivery = async (delivery: DeliveryRecord, nextStage: DeliveryStage) => {
    if (!user) return;
    setAdvancingId(delivery.id);
    try {
      await deliveryService.updateDeliveryStage(delivery.id, nextStage, user);
      showToast(
        appConfig.isMockData ? 'Updated locally (Demo Mode)' : 'Mission updated',
        `${delivery.id} moved to ${nextStage}.`,
        'success',
      );
      await loadData();
    } catch (err) {
      showToast(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to update mission status.',
        'error',
      );
    } finally {
      setAdvancingId(null);
    }
  };

  if (!user) return null;

  const nextAction = activeRun ? NEXT_STAGE_ACTION[activeRun.currentStage] : undefined;

  return (
    <div className="space-y-8">
      {/* Editorial Mission Banner */}
      <section className="relative overflow-hidden rounded-sm border border-[#E7E5DF] bg-[#263D32]">
        <SafeImage
          src={EDITORIAL_IMAGES.volunteers}
          alt="Volunteers packing essential supply bundles together"
          fallbackTitle="Mission Board"
          className="absolute inset-0 h-full w-full object-cover object-[center_28%] opacity-40"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#1D2F26]/95 via-[#1D2F26]/82 to-[#1D2F26]/45"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-6 px-6 py-8 sm:px-8 sm:py-10 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#D99A61]">
              Volunteer Mission Board
            </p>
            <h1 className="mt-2 font-editorial text-3xl leading-tight text-[#FCFBF7] sm:text-4xl">
              Good to see you, {user.fullName.split(' ')[0]}.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#FCFBF7]/82">
              {openMissions.length > 0
                ? `${openMissions.length} open ${openMissions.length === 1 ? 'route needs' : 'routes need'} a driver today. Advance your active delivery or accept a nearby pickup.`
                : 'No open pickup routes are waiting right now. Focus on your active handoffs below.'}
            </p>

            {/* Inline summary line (no boxed stat cards) */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#FCFBF7]/18 pt-4 text-xs text-[#FCFBF7]/85">
              <span>
                <span className="font-mono text-sm font-medium text-[#FCFBF7] tabular-nums">
                  {openMissions.length}
                </span>{' '}
                open missions
              </span>
              <span aria-hidden="true" className="text-[#FCFBF7]/35">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#FCFBF7] tabular-nums">
                  {activeRun ? 1 : 0}
                </span>{' '}
                in transit
              </span>
              <span aria-hidden="true" className="text-[#FCFBF7]/35">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#FCFBF7] tabular-nums">
                  {awaitingConfirmation.length}
                </span>{' '}
                awaiting receipt
              </span>
              <span aria-hidden="true" className="text-[#FCFBF7]/35">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#FCFBF7] tabular-nums">
                  {completedCount}
                </span>{' '}
                verified complete
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              to="/volunteer/pickups"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-sm bg-[#D99A61] px-5 py-2 text-sm font-semibold text-[#292D29] transition-colors hover:bg-[#C6864C] whitespace-nowrap"
            >
              Browse open routes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <RoleStatsStrip role={UserRole.VOLUNTEER} paused={loading} />

      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SkeletonBlock className="h-80 lg:col-span-7" />
          <SkeletonBlock className="h-80 lg:col-span-5" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* LEFT: Active Delivery Journey + Prominent Next Action */}
          <div className="space-y-6 lg:col-span-7">
            <section aria-label="Active delivery mission">
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <h2 className="font-editorial text-2xl text-[#263D32]">Active delivery journey</h2>
                <Link
                  to="/volunteer/deliveries"
                  className="text-xs font-medium text-[#263D32] hover:underline whitespace-nowrap"
                >
                  All transit logs
                </Link>
              </div>

              {activeRun ? (
                <article className="border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm">
                  {/* Top Mission Identity */}
                  <div className="flex flex-col justify-between gap-4 border-b border-[#E7E5DF] p-6 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F645E]">
                        <span className="font-mono font-medium text-[#263D32]">{activeRun.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeRun.category}</span>
                        <span aria-hidden="true">·</span>
                        <StatusText value={activeRun.currentStage} />
                      </div>
                      <h3 className="mt-2 font-editorial text-2xl text-[#263D32]">
                        {activeRun.quantity} {activeRun.unit} · {activeRun.itemName}
                      </h3>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#5F645E]">
                        <Clock className="h-3.5 w-3.5 text-[#718B73]" aria-hidden="true" />
                        <span>ETA: {activeRun.estimatedArrival}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#5F645E]">
                      <Phone className="h-3.5 w-3.5 text-[#718B73]" aria-hidden="true" />
                      <span className="font-mono">{activeRun.volunteerPhone}</span>
                    </div>
                  </div>

                  {/* Visual Route Schematic */}
                  <div className="border-b border-[#E7E5DF] bg-[#F6F2E9]/55 px-6 py-4">
                    <RouteSchematic
                      originName={activeRun.collectionCentreName}
                      originDetail={activeRun.collectionAddress}
                      destinationName={activeRun.shelterName}
                      destinationDetail={activeRun.shelterAddress}
                    />
                  </div>

                  {/* 5-Stage Horizontal/Vertical Timeline */}
                  <div className="px-6 py-6">
                    <DeliveryTimeline delivery={activeRun} />
                  </div>

                  {/* Prominent Next Action Bar */}
                  {nextAction && (
                    <div className="flex flex-col justify-between gap-4 border-t border-[#E7E5DF] bg-[#F6F2E9]/70 px-6 py-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-xs font-semibold text-[#263D32]">Next mission step</p>
                        <p className="text-xs text-[#5F645E]">{nextAction.hint}</p>
                      </div>
                      <Button
                        size="lg"
                        loading={advancingId === activeRun.id}
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                        onClick={() => handleAdvanceDelivery(activeRun, nextAction.next)}
                      >
                        {nextAction.label}
                      </Button>
                    </div>
                  )}
                </article>
              ) : (
                <EmptyState
                  title="No delivery currently in transit"
                  description="Accept one of the open missions on the right to start your next pickup route."
                  actionLabel="Browse open routes"
                  onAction={() => {
                    if (openMissions[0]) {
                      setClaimTarget(openMissions[0]);
                    } else {
                      navigate('/volunteer/pickups');
                    }
                  }}
                />
              )}
            </section>

            {/* Quiet Band: Delivered Runs Awaiting Shelter Verification */}
            {awaitingConfirmation.length > 0 && (
              <section aria-label="Awaiting shelter confirmation" className="pt-2">
                <h2 className="mb-3 font-editorial text-lg text-[#263D32]">
                  Handed over · awaiting shelter receipt
                </h2>
                <div className="divide-y divide-[#E7E5DF] border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm">
                  {awaitingConfirmation.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-[#5F645E]">
                          <span className="font-mono text-[#263D32]">{d.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{d.estimatedArrival}</span>
                        </div>
                        <p className="mt-1 truncate text-sm font-medium text-[#292D29]">
                          {d.quantity} {d.unit} · {d.itemName} → {d.shelterName}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#718B73]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delivered by you
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT: Available Nearby Missions Queue */}
          <aside aria-label="Available nearby missions" className="space-y-4 lg:col-span-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-editorial text-2xl text-[#263D32]">Nearby open missions</h2>
              <Link
                to="/volunteer/pickups"
                className="text-xs font-medium text-[#263D32] hover:underline whitespace-nowrap"
              >
                Filter & sort ({openMissions.length})
              </Link>
            </div>

            {openMissions.length === 0 ? (
              <div className="border border-[#E7E5DF] bg-[#FCFBF7] p-8 text-center rounded-sm">
                <p className="font-editorial text-lg text-[#263D32]">All routes claimed</p>
                <p className="mt-1 text-xs text-[#5F645E]">
                  New pickup missions appear here once collection centres allocate stock.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {openMissions.map((p) => (
                  <article
                    key={p.id}
                    className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm transition-colors hover:border-[#718B73]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#5F645E]">
                        {p.id} · {p.estimatedDistanceKm} km
                      </span>
                      <StatusText value={p.urgency} />
                    </div>

                    <h3 className="mt-2.5 font-editorial text-xl text-[#263D32]">
                      {p.quantity} {p.unit} · {p.itemName}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#737871]">
                      {p.category}
                      {p.size ? ` · Size ${p.size}` : ''}
                    </p>

                    <div className="mt-4 border-t border-[#E7E5DF] pt-3.5">
                      <RouteSchematic
                        compact
                        originName={p.collectionCentreName}
                        destinationName={p.shelterName}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E5DF] pt-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-[#5F645E]">
                        <MapPin className="h-3.5 w-3.5 text-[#718B73]" aria-hidden="true" />
                        <span className="font-mono tabular-nums">
                          Due {formatDeadline(p.pickupDeadline)}
                        </span>
                      </div>
                      <Button size="sm" onClick={() => setClaimTarget(p)}>
                        Accept mission
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      <ClaimPickupModal
        pickup={claimTarget}
        volunteer={user}
        open={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        onRefreshNeeded={loadData}
        onClaimSuccess={(claimed) => {
          showToast(
            appConfig.isMockData ? 'Accepted locally (Demo Mode)' : 'Mission accepted',
            `${claimed.id} is now in your active delivery journey.`,
            'success',
          );
          loadData();
        }}
      />
    </div>
  );
}
