import React, { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { appConfig } from '../../config/env';
import {
  ApiError,
  ClaimSimulationMode,
  PickupAssignment,
  UserProfile,
} from '../../types';
import { pickupService } from '../../services/pickupService';
import { formatDeadline } from '../../utils/format';
import { Modal } from './Modal';
import { Button } from '../common/Button';
import { StatusText } from '../common/StatusText';

interface ClaimPickupModalProps {
  pickup: PickupAssignment | null;
  volunteer: UserProfile;
  open: boolean;
  onClose: () => void;
  onClaimSuccess: (pickup: PickupAssignment) => void;
  onRefreshNeeded: () => void;
}

export function ClaimPickupModal({
  pickup,
  volunteer,
  open,
  onClose,
  onClaimSuccess,
  onRefreshNeeded,
}: ClaimPickupModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [simMode, setSimMode] = useState<ClaimSimulationMode>('normal');

  useEffect(() => {
    if (open) {
      setError(null);
      setSimMode('normal');
    }
  }, [open, pickup?.id]);

  if (!pickup) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await pickupService.claimPickup(pickup.id, volunteer, simMode);
      onClaimSuccess(result.pickup);
      onClose();
    } catch (err) {
      const apiErr =
        err instanceof ApiError
          ? err
          : new ApiError('Unexpected error while claiming pickup.', 500);
      setError(apiErr);
      if (apiErr.status === 409 || apiErr.status === 404) {
        onRefreshNeeded();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Confirm pickup assignment"
      subtitle={`Assignment ${pickup.id} · Please verify route and load capacity before claiming.`}
      size="md"
    >
      <div className="space-y-4">
        <div className="divide-y divide-[#E7E5DF] border border-[#E7E5DF] bg-[#F6F2E9]/45 rounded-sm text-sm">
          <div className="flex items-start justify-between gap-4 px-4 py-3">
            <span className="text-[#5F645E]">Collection centre</span>
            <span className="text-right font-medium text-[#292D29]">
              {pickup.collectionCentreName}
              <span className="block text-xs font-normal text-[#5F645E]">
                {pickup.collectionAddress}
              </span>
            </span>
          </div>
          <div className="flex items-start justify-between gap-4 px-4 py-3">
            <span className="text-[#5F645E]">Destination shelter</span>
            <span className="text-right font-medium text-[#292D29]">
              {pickup.shelterName}
              <span className="block text-xs font-normal text-[#5F645E]">
                {pickup.shelterAddress}
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[#5F645E]">Items & quantity</span>
            <span className="text-right">
              <span className="font-mono text-sm font-medium text-[#263D32] tabular-nums">
                {pickup.quantity} {pickup.unit} · {pickup.itemName}
              </span>
              <span className="block text-[11px] text-[#5F645E]">
                {pickup.category}
                {pickup.size ? ` · Size ${pickup.size}` : ''}
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[#5F645E]">Urgency & deadline</span>
            <div className="flex items-center gap-3">
              <StatusText value={pickup.urgency} />
              <span className="text-[#C3C0B7]" aria-hidden="true">·</span>
              <span className="font-mono text-xs text-[#292D29] tabular-nums">
                {formatDeadline(pickup.pickupDeadline)}
              </span>
            </div>
          </div>
        </div>

        {/* Demo mode error simulator for hackathon judges & AWS integration testing */}
        {appConfig.isMockData && (
          <div className="border border-dashed border-[#D5D2C9] bg-[#F6F2E9]/50 p-3.5 rounded-sm">
            <label
              htmlFor="sim-response-select"
              className="block text-xs font-medium text-[#292D29]"
            >
              Demo backend response preview
            </label>
            <p className="mt-0.5 text-[11px] text-[#5F645E]">
              Simulates authoritative DynamoDB conditional-write responses from the backend.
            </p>
            <select
              id="sim-response-select"
              value={simMode}
              onChange={(e) => setSimMode(e.target.value as ClaimSimulationMode)}
              className="mt-2 min-h-[36px] w-full rounded-sm border border-[#D5D2C9] bg-[#FCFBF7] px-2.5 text-xs text-[#292D29]"
            >
              <option value="normal">HTTP 200 — Successful atomic claim</option>
              <option value="conflict_409">HTTP 409 — Already claimed by another volunteer</option>
              <option value="unauthorized_401">HTTP 401 — Session expired</option>
              <option value="forbidden_403">HTTP 403 — Unauthorized role</option>
              <option value="not_found_404">HTTP 404 — Pickup unavailable</option>
              <option value="server_500">HTTP 500 — Server error</option>
              <option value="network_error">Network failure — Retryable error</option>
            </select>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 border border-[#9B2C2C]/35 bg-[#FCFBF7] p-3.5 rounded-sm text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9B2C2C]" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#9B2C2C]">
                {error.status === 409
                  ? 'Already claimed'
                  : error.status === 404
                    ? 'No longer available'
                    : error.status > 0
                      ? `HTTP ${error.status}`
                      : 'Connection error'}
              </p>
              <p className="mt-0.5 text-xs text-[#292D29]">{error.message}</p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {error?.status === 409 || error?.status === 404 ? 'Close' : 'Cancel'}
          </Button>
          {error && (error.status === 0 || error.status >= 500) ? (
            <Button
              loading={submitting}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={handleConfirm}
            >
              Retry claim
            </Button>
          ) : (
            <Button
              loading={submitting}
              disabled={error?.status === 409 || error?.status === 404}
              onClick={handleConfirm}
            >
              Confirm & claim pickup
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
