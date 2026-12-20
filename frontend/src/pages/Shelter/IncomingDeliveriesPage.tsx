import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deliveryService } from '../../services/deliveryService';
import { DeliveryRecord, DeliveryStage } from '../../types';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { DeliveryTimeline } from '../../components/dashboard/DeliveryTimeline';

export function IncomingDeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDeliveries = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await deliveryService.listDeliveries();
      setDeliveries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load incoming deliveries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveries();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-[#263D32]">Incoming deliveries</h1>
        <p className="mt-1 text-sm text-[#5F645E]">
          Track assigned volunteers, collection centres, and arrival progress in real time.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDeliveries} />
      ) : deliveries.length === 0 ? (
        <EmptyState
          title="No deliveries scheduled"
          description="Incoming deliveries assigned to your shelter will appear here once claimed by volunteers."
        />
      ) : (
        <div className="space-y-5">
          {deliveries.map((delivery) => (
            <article
              key={delivery.id}
              className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-[#E7E5DF] pb-4 md:flex-row md:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F645E]">
                    <span className="font-mono text-[#263D32]">{delivery.id}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText value={delivery.currentStage} />
                    <span aria-hidden="true">·</span>
                    <span>ETA: {delivery.estimatedArrival}</span>
                  </div>
                  <h2 className="mt-1.5 font-editorial text-xl text-[#263D32]">
                    {delivery.quantity} {delivery.unit} · {delivery.itemName}
                  </h2>
                  <p className="mt-1 text-xs text-[#5F645E]">
                    {delivery.category} · From <span className="font-medium text-[#292D29]">{delivery.collectionCentreName}</span> · Volunteer:{' '}
                    <span className="font-medium text-[#292D29]">{delivery.volunteerName}</span> ({delivery.volunteerPhone})
                  </p>
                </div>

                {delivery.currentStage === DeliveryStage.DELIVERED && (
                  <Link
                    to="/shelter/confirm-receipt"
                    className="inline-flex min-h-[38px] items-center justify-center rounded-sm bg-[#263D32] px-4 py-2 text-xs font-medium text-[#FCFBF7] whitespace-nowrap hover:bg-[#1D3027]"
                  >
                    Confirm receipt
                  </Link>
                )}
              </div>

              <div className="pt-5">
                <DeliveryTimeline delivery={delivery} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
