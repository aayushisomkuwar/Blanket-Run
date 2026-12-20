import React, { useEffect, useMemo, useState } from 'react';
import { RoleStatsStrip } from '../../components/dashboard/RoleStatsStrip';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Plus, Truck } from 'lucide-react';
import { appConfig } from '../../config/env';
import { EDITORIAL_IMAGES } from '../../constants/images';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { deliveryService } from '../../services/deliveryService';
import { shelterService } from '../../services/shelterService';
import {
  DeliveryRecord,
  DeliveryStage,
  FulfilmentStatus,
  ShelterRequest,
  UrgencyLevel,
  UserRole,
} from '../../types';
import { formatDate } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Textarea } from '../../components/common/Input';
import { SafeImage } from '../../components/common/SafeImage';
import { SkeletonBlock } from '../../components/common/Skeleton';
import { StatusText } from '../../components/common/StatusText';
import { DeliveryTimeline } from '../../components/dashboard/DeliveryTimeline';
import {
  RequestFormModal,
  RequestFormValues,
} from '../../components/dashboard/RequestFormModal';
import { Modal } from '../../components/modals/Modal';

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  [UrgencyLevel.CRITICAL]: 0,
  [UrgencyLevel.HIGH]: 1,
  [UrgencyLevel.MEDIUM]: 2,
  [UrgencyLevel.NORMAL]: 3,
};

type TriageFilter = 'All' | UrgencyLevel.CRITICAL | UrgencyLevel.HIGH | 'Open';

export function ShelterOverviewPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<ShelterRequest[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [triageFilter, setTriageFilter] = useState<TriageFilter>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reqModalOpen, setReqModalOpen] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<DeliveryRecord | null>(null);
  const [receiptNotes, setReceiptNotes] = useState('');
  const [confirming, setConfirming] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqs, dels] = await Promise.all([
        shelterService.listRequests(),
        deliveryService.listDeliveries(),
      ]);
      setRequests(reqs);
      setDeliveries(dels);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Needs Desk.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const criticalCount = useMemo(
    () =>
      requests.filter(
        (r) => r.urgency === UrgencyLevel.CRITICAL && r.remainingQuantity > 0,
      ).length,
    [requests],
  );
  const openCount = useMemo(
    () => requests.filter((r) => r.remainingQuantity > 0).length,
    [requests],
  );
  const fulfilledCount = useMemo(
    () => requests.filter((r) => r.fulfilmentStatus === FulfilmentStatus.FULFILLED).length,
    [requests],
  );
  const incomingDeliveries = useMemo(
    () => deliveries.filter((d) => d.currentStage !== DeliveryStage.RECEIPT_CONFIRMED),
    [deliveries],
  );
  const awaitingSignoffCount = useMemo(
    () => deliveries.filter((d) => d.currentStage === DeliveryStage.DELIVERED).length,
    [deliveries],
  );

  const triagedRequests = useMemo(() => {
    return [...requests]
      .filter((r) => {
        if (triageFilter === 'All') return true;
        if (triageFilter === 'Open') return r.remainingQuantity > 0;
        return r.urgency === triageFilter;
      })
      .sort((a, b) => {
        const uDiff = URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency];
        if (uDiff !== 0) return uDiff;
        return a.requiredDate.localeCompare(b.requiredDate);
      });
  }, [requests, triageFilter]);

  const handleCreateRequest = async (values: RequestFormValues) => {
    if (!user) return;
    await shelterService.createRequest({
      ...values,
      shelterId: user.id,
      shelterName: user.organizationName || user.fullName,
    });
    showToast(
      appConfig.isMockData ? 'Requested locally (Demo Mode)' : 'Requirement submitted',
      `${values.quantityRequired} ${values.unit} · ${values.itemName}`,
      'success',
    );
    await loadData();
  };

  const handleConfirmReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmTarget || !user) return;
    setConfirming(true);
    try {
      await deliveryService.confirmReceipt(confirmTarget.id, user, receiptNotes);
      showToast(
        appConfig.isMockData ? 'Confirmed locally (Demo Mode)' : 'Receipt confirmed',
        `${confirmTarget.id} (${confirmTarget.quantity} ${confirmTarget.unit} · ${confirmTarget.itemName}) verified.`,
        'success',
      );
      setConfirmTarget(null);
      setReceiptNotes('');
      await loadData();
    } catch (err) {
      showToast(
        'Confirmation failed',
        err instanceof Error ? err.message : 'Please try again.',
        'error',
      );
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Calm Triage Desk Header — distinctly warm, light, editorial (different from Volunteer banner) */}
      <header className="border-b border-[#D5D2C9] pb-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-medium text-[#718B73]">
              Shelter Needs Desk · {user?.organizationName || 'Shelter workspace'}
            </p>
            <h1 className="mt-2 font-editorial text-3xl text-[#263D32] sm:text-4xl">
              {criticalCount > 0
                ? `${criticalCount} critical ${criticalCount === 1 ? 'shortage needs' : 'shortages need'} attention.`
                : 'Supply requirements & incoming aid.'}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5F645E]">
              <span>
                <span className="font-mono text-sm font-medium text-[#9B2C2C] tabular-nums">
                  {criticalCount}
                </span>{' '}
                critical
              </span>
              <span aria-hidden="true" className="text-[#C3C0B7]">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#263D32] tabular-nums">
                  {openCount}
                </span>{' '}
                open requests
              </span>
              <span aria-hidden="true" className="text-[#C3C0B7]">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#263D32] tabular-nums">
                  {incomingDeliveries.length}
                </span>{' '}
                incoming deliveries
              </span>
              {awaitingSignoffCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#C3C0B7]">·</span>
                  <span className="font-medium text-[#9A5B22]">
                    <span className="font-mono text-sm tabular-nums">{awaitingSignoffCount}</span>{' '}
                    awaiting receipt sign-off
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-[#C3C0B7]">·</span>
              <span>
                <span className="font-mono text-sm font-medium text-[#718B73] tabular-nums">
                  {fulfilledCount}
                </span>{' '}
                fulfilled
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setReqModalOpen(true)}>
              New requirement
            </Button>
            <Link
              to="/shelter/requirements"
              className="inline-flex min-h-[46px] items-center rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-4 py-2 text-sm font-medium text-[#292D29] transition-colors hover:border-[#263D32] whitespace-nowrap"
            >
              Full register
            </Link>
          </div>
        </div>
      </header>

      <RoleStatsStrip role={UserRole.SHELTER} paused={loading} />

      {loading ? (
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          <SkeletonBlock className="h-96 lg:col-span-7" />
          <SkeletonBlock className="h-96 lg:col-span-5" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT: Priority-Organized Shortage Board */}
          <section aria-label="Priority requirements triage" className="lg:col-span-7 space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="font-editorial text-2xl text-[#263D32]">Priority triage</h2>
              <div className="flex items-center gap-1 rounded-sm border border-[#E7E5DF] bg-[#FCFBF7] p-1">
                {(['All', UrgencyLevel.CRITICAL, UrgencyLevel.HIGH, 'Open'] as TriageFilter[]).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setTriageFilter(tab)}
                      className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        triageFilter === tab
                          ? 'bg-[#263D32] text-[#FCFBF7]'
                          : 'text-[#5F645E] hover:text-[#292D29]'
                      }`}
                    >
                      {tab}
                    </button>
                  ),
                )}
              </div>
            </div>

            {triagedRequests.length === 0 ? (
              <EmptyState
                title="No requirements match this priority"
                description="Switch filters or post a new requirement so collection centres can allocate stock."
                actionLabel="New requirement"
                onAction={() => setReqModalOpen(true)}
              />
            ) : (
              <div className="divide-y divide-[#E7E5DF] border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm">
                {triagedRequests.map((req) => {
                  const pct =
                    req.quantityRequired > 0
                      ? Math.min(100, Math.round((req.quantityAllocated / req.quantityRequired) * 100))
                      : 0;
                  const isCritical = req.urgency === UrgencyLevel.CRITICAL && req.remainingQuantity > 0;

                  return (
                    <article
                      key={req.id}
                      className={`p-5 transition-colors ${isCritical ? 'bg-[#FCFBF7]' : 'bg-[#FCFBF7]'}`}
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F645E]">
                            <StatusText value={req.urgency} />
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#263D32]">{req.id}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {req.category}
                              {req.isCustomItem ? ' (Custom)' : ''}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-editorial text-xl text-[#263D32]">
                            {req.itemName}
                          </h3>
                          {(req.specifications || req.size || req.notes) && (
                            <p className="mt-1 text-xs leading-relaxed text-[#5F645E]">
                              {req.size ? `Size ${req.size} · ` : ''}
                              {req.specifications || req.notes}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 sm:text-right">
                          <p className="font-mono text-lg font-medium text-[#263D32] tabular-nums">
                            {req.remainingQuantity} {req.unit}
                          </p>
                          <p className="text-[11px] text-[#737871]">
                            {req.remainingQuantity > 0
                              ? `still needed of ${req.quantityRequired}`
                              : 'fully allocated'}
                          </p>
                        </div>
                      </div>

                      {/* Fulfilment Progress Bar */}
                      <div className="mt-4">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E7E5DF]">
                          <div
                            className={`h-full transition-all ${
                              isCritical
                                ? 'bg-[#D99A61]'
                                : pct >= 100
                                  ? 'bg-[#263D32]'
                                  : 'bg-[#718B73]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5F645E]">
                          <span className="font-mono tabular-nums">
                            {req.quantityAllocated} / {req.quantityRequired} {req.unit} allocated ({pct}%)
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono tabular-nums">
                              Needed by {formatDate(req.requiredDate)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusText value={req.fulfilmentStatus} />
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* RIGHT: Incoming Donations & Inline Receipt Verification */}
          <aside aria-label="Incoming deliveries and receipt verification" className="lg:col-span-5 space-y-5">
            <div className="overflow-hidden rounded-sm border border-[#E7E5DF] bg-[#FCFBF7]">
              <div className="relative h-36 w-full bg-[#263D32]">
                <SafeImage
                  src={EDITORIAL_IMAGES.shelter}
                  alt="Warm dignified shelter resting hall prepared with folded woollen blankets"
                  fallbackTitle="Incoming donations"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#192820]/85 via-[#192820]/35 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 text-[#FCFBF7]">
                  <p className="text-[11px] font-medium text-[#D99A61]">Receiving dock</p>
                  <h2 className="font-editorial text-xl">Incoming donations</h2>
                </div>
              </div>

              <div className="divide-y divide-[#E7E5DF]">
                {incomingDeliveries.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-[#718B73]" />
                    <p className="font-editorial text-lg text-[#263D32]">All arrivals verified</p>
                    <p className="mt-1 text-xs text-[#5F645E]">
                      Incoming volunteer deliveries will appear here with live stage tracking.
                    </p>
                  </div>
                ) : (
                  incomingDeliveries.map((d) => {
                    const readyToSign = d.currentStage === DeliveryStage.DELIVERED;
                    return (
                      <article key={d.id} className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F645E]">
                              <span className="font-mono text-[#263D32]">{d.id}</span>
                              <span aria-hidden="true">·</span>
                              <StatusText value={d.currentStage} />
                            </div>
                            <h3 className="mt-1 font-editorial text-lg text-[#263D32]">
                              {d.quantity} {d.unit} · {d.itemName}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#5F645E]">
                              From {d.collectionCentreName} · {d.volunteerName}
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#737871]">
                              <Truck className="h-3 w-3" aria-hidden="true" />
                              {d.estimatedArrival}
                            </p>
                          </div>
                        </div>

                        {/* Compact mobile-friendly vertical timeline inside the rail */}
                        <div className="border-t border-[#E7E5DF] pt-4">
                          <div className="md:hidden">
                            <DeliveryTimeline delivery={d} />
                          </div>
                          <div className="hidden md:block">
                            <p className="text-[11px] font-medium text-[#5F645E] mb-2">
                              Fulfilment progress
                            </p>
                            <div className="grid grid-cols-5 gap-1">
                              {[
                                DeliveryStage.PICKUP_CLAIMED,
                                DeliveryStage.ITEMS_COLLECTED,
                                DeliveryStage.IN_TRANSIT,
                                DeliveryStage.DELIVERED,
                                DeliveryStage.RECEIPT_CONFIRMED,
                              ].map((stage, idx, arr) => {
                                const curIdx = arr.indexOf(d.currentStage);
                                const filled = idx <= curIdx;
                                return (
                                  <div key={stage} className="space-y-1">
                                    <div
                                      className={`h-1.5 rounded-full ${
                                        filled
                                          ? idx === curIdx && !readyToSign
                                            ? 'bg-[#D99A61]'
                                            : 'bg-[#263D32]'
                                          : 'bg-[#E7E5DF]'
                                      }`}
                                    />
                                    <p className="truncate text-[10px] text-[#737871]" title={stage}>
                                      {stage.split(' ')[0]}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <Link
                            to="/shelter/deliveries"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#5F645E] hover:text-[#263D32] hover:underline"
                          >
                            Full timeline <ArrowRight className="h-3 w-3" />
                          </Link>
                          {readyToSign ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                setConfirmTarget(d);
                                setReceiptNotes('');
                              }}
                            >
                              Confirm receipt
                            </Button>
                          ) : (
                            <span className="text-[11px] text-[#737871]">In progress</span>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      <RequestFormModal
        open={reqModalOpen}
        onClose={() => setReqModalOpen(false)}
        defaultLocation={user?.location || 'Shivajinagar, Pune'}
        onSubmit={handleCreateRequest}
      />

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Confirm delivery receipt"
        subtitle={
          confirmTarget
            ? `${confirmTarget.id} · ${confirmTarget.quantity} ${confirmTarget.unit} · ${confirmTarget.itemName}`
            : undefined
        }
      >
        <form onSubmit={handleConfirmReceipt} className="space-y-4">
          <p className="text-sm text-[#5F645E]">
            {appConfig.isMockData
              ? 'Demo Mode: Confirming updates local browser state only and does not write to AWS.'
              : 'Verify that all listed items arrived in acceptable condition.'}
          </p>
          <Textarea
            label="Receipt notes (optional)"
            placeholder="e.g. Verified count, dry and sealed."
            value={receiptNotes}
            onChange={(e) => setReceiptNotes(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setConfirmTarget(null)} disabled={confirming}>
              Cancel
            </Button>
            <Button type="submit" loading={confirming}>
              Confirm receipt
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
