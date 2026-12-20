import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { appConfig } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { deliveryService } from '../../services/deliveryService';
import { DeliveryRecord, DeliveryStage } from '../../types';
import { Button } from '../../components/common/Button';
import { Textarea } from '../../components/common/Input';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { Modal } from '../../components/modals/Modal';

export function ConfirmReceiptPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [targetDelivery, setTargetDelivery] = useState<DeliveryRecord | null>(null);
  const [receiptNotes, setReceiptNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDeliveries = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await deliveryService.listDeliveries();
      setDeliveries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load deliveries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveries();
  }, []);

  const awaitingConfirmation = deliveries.filter(
    (d) => d.currentStage === DeliveryStage.DELIVERED,
  );
  const confirmed = deliveries.filter(
    (d) => d.currentStage === DeliveryStage.RECEIPT_CONFIRMED,
  );

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetDelivery || !user) return;
    setSubmitting(true);
    try {
      await deliveryService.confirmReceipt(targetDelivery.id, user, receiptNotes);
      showToast(
        appConfig.isMockData ? 'Confirmed locally (Demo Mode)' : 'Receipt confirmed',
        `Recorded sign-off for ${targetDelivery.id} (${targetDelivery.quantity} ${targetDelivery.unit} · ${targetDelivery.itemName})`,
        'success',
      );
      setTargetDelivery(null);
      setReceiptNotes('');
      await loadDeliveries();
    } catch (err) {
      showToast(
        'Confirmation failed',
        err instanceof Error ? err.message : 'Please try again.',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-editorial text-3xl text-[#263D32]">Confirm receipt</h1>
        <p className="mt-1 text-sm text-[#5F645E]">
          Verify delivered item quantities and complete the final stage of the donation journey.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} columns={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDeliveries} />
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="font-editorial text-xl text-[#263D32]">Awaiting shelter sign-off</h2>
            {awaitingConfirmation.length === 0 ? (
              <EmptyState
                title="All deliveries verified"
                description="There are no pending deliveries awaiting shelter receipt confirmation."
                icon={<CheckCircle2 className="h-5 w-5" />}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {awaitingConfirmation.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-col justify-between border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-[#263D32]">{d.id}</span>
                        <StatusText value={d.currentStage} />
                      </div>
                      <h3 className="mt-2 font-editorial text-xl text-[#263D32]">
                        {d.quantity} {d.unit} · {d.itemName}
                      </h3>
                      <p className="mt-1 text-xs text-[#5F645E]">
                        {d.category} · From {d.collectionCentreName} · Delivered by {d.volunteerName}
                      </p>
                      <p className="mt-1 text-xs text-[#737871]">
                        Status detail: {d.estimatedArrival}
                      </p>
                    </div>
                    <div className="mt-5 flex justify-end">
                      <Button
                        size="sm"
                        disabled={d.currentStage !== DeliveryStage.DELIVERED}
                        onClick={() => {
                          setTargetDelivery(d);
                          setReceiptNotes('');
                        }}
                      >
                        {d.currentStage === DeliveryStage.DELIVERED
                          ? 'Confirm delivery received'
                          : 'Waiting for arrival'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {confirmed.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-editorial text-xl text-[#263D32]">Recently confirmed</h2>
              <div className="border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E7E5DF] bg-[#F6F2E9]/60 text-xs font-medium text-[#5F645E]">
                        <th className="px-4 py-3">Delivery ID</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Confirmed by</th>
                        <th className="px-4 py-3">Confirmed at</th>
                        <th className="px-4 py-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E5DF]">
                      {confirmed.map((d) => (
                        <tr key={d.id}>
                          <td className="px-4 py-3 font-mono text-xs text-[#263D32]">{d.id}</td>
                          <td className="px-4 py-3 font-mono text-xs tabular-nums">
                            {d.quantity} {d.unit} · {d.itemName}
                          </td>
                          <td className="px-4 py-3 text-xs">{d.receiptConfirmedBy || 'Shelter staff'}</td>
                          <td className="px-4 py-3 font-mono text-xs text-[#5F645E] tabular-nums">
                            {d.receiptConfirmedAt || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#5F645E]">{d.receiptNotes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      <Modal
        open={Boolean(targetDelivery)}
        onClose={() => setTargetDelivery(null)}
        title="Confirm delivery receipt"
        subtitle={
          targetDelivery
            ? `${targetDelivery.id} · ${targetDelivery.quantity} ${targetDelivery.unit} · ${targetDelivery.itemName} from ${targetDelivery.collectionCentreName}`
            : undefined
        }
      >
        <form onSubmit={handleConfirm} className="space-y-4">
          <p className="text-sm text-[#5F645E]">
            {appConfig.isMockData
              ? 'Demo Mode: This updates local preview state only and does not write to AWS.'
              : 'By confirming receipt, you verify that the shelter has received the listed items and authorize the completion record on AWS.'}
          </p>
          <Textarea
            label="Receipt notes (optional)"
            placeholder="e.g. All items counted, clean, and sealed as listed."
            value={receiptNotes}
            onChange={(e) => setReceiptNotes(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setTargetDelivery(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Confirm receipt
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
