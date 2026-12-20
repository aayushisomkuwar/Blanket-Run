import React, { useEffect, useState } from 'react';
import { appConfig } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { deliveryService } from '../../services/deliveryService';
import { DeliveryRecord, DeliveryStage } from '../../types';
import { Button } from '../../components/common/Button';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { DeliveryTimeline } from '../../components/dashboard/DeliveryTimeline';

const NEXT_VOLUNTEER_STAGE: Partial<Record<DeliveryStage, { next: DeliveryStage; label: string }>> = {
  [DeliveryStage.PICKUP_CLAIMED]: {
    next: DeliveryStage.ITEMS_COLLECTED,
    label: 'Mark items collected',
  },
  [DeliveryStage.ITEMS_COLLECTED]: {
    next: DeliveryStage.IN_TRANSIT,
    label: 'Mark in transit',
  },
  [DeliveryStage.IN_TRANSIT]: {
    next: DeliveryStage.DELIVERED,
    label: 'Mark delivered',
  },
};

export function DeliveriesPage({ completedOnly = false }: { completedOnly?: boolean }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadDeliveries = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await deliveryService.listDeliveries();
      const filtered = completedOnly
        ? data.filter((d) => d.currentStage === DeliveryStage.RECEIPT_CONFIRMED)
        : data.filter((d) => d.currentStage !== DeliveryStage.RECEIPT_CONFIRMED);
      setDeliveries(filtered);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load deliveries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveries();
  }, [completedOnly]);

  const handleAdvance = async (delivery: DeliveryRecord, nextStage: DeliveryStage) => {
    if (!user) return;
    setUpdatingId(delivery.id);
    try {
      await deliveryService.updateDeliveryStage(delivery.id, nextStage, user);
      showToast(
        appConfig.isMockData ? 'Updated locally (Demo Mode)' : 'Status updated',
        `${delivery.id} moved to ${nextStage}`,
        'success',
      );
      await loadDeliveries();
    } catch (err) {
      showToast(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to update delivery status.',
        'error',
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-[#263D32]">
          {completedOnly ? 'Completed deliveries' : 'Active deliveries'}
        </h1>
        <p className="mt-1 text-sm text-[#5F645E]">
          {completedOnly
            ? 'Deliveries verified and signed off by partner shelter staff.'
            : 'Record transit progress along the five-stage delivery timeline. Final receipt confirmation is completed by the shelter.'}
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={3} columns={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDeliveries} />
      ) : deliveries.length === 0 ? (
        <EmptyState
          title={completedOnly ? 'No completed deliveries yet' : 'No active deliveries'}
          description={
            completedOnly
              ? 'Once shelters confirm receipt of your deliveries, completed records will appear here.'
              : 'Claim an open pickup to start tracking your next winter supply delivery.'
          }
        />
      ) : (
        <div className="space-y-5">
          {deliveries.map((d) => {
            const transition = NEXT_VOLUNTEER_STAGE[d.currentStage];
            return (
              <article
                key={d.id}
                className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-[#E7E5DF] pb-4 md:flex-row md:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F645E]">
                      <span className="font-mono font-medium text-[#263D32]">{d.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{d.pickupId}</span>
                      <span aria-hidden="true">·</span>
                      <StatusText value={d.currentStage} />
                    </div>
                    <h2 className="mt-1.5 font-editorial text-xl text-[#263D32]">
                      {d.quantity} {d.unit} · {d.itemName} → {d.shelterName}
                    </h2>
                    <p className="mt-1 text-xs text-[#5F645E]">
                      {d.category} · {d.collectionCentreName} ({d.collectionAddress}) → {d.shelterAddress}
                    </p>
                  </div>

                  {!completedOnly && transition && (
                    <Button
                      size="sm"
                      loading={updatingId === d.id}
                      onClick={() => handleAdvance(d, transition.next)}
                    >
                      {transition.label}
                    </Button>
                  )}

                  {!completedOnly && d.currentStage === DeliveryStage.DELIVERED && (
                    <p className="text-xs font-medium text-[#5F645E]">
                      Awaiting shelter receipt confirmation
                    </p>
                  )}
                </div>

                <div className="pt-5">
                  <DeliveryTimeline delivery={d} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
