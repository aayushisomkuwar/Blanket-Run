import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, GitMerge } from 'lucide-react';
import { appConfig } from '../../config/env';
import { useToast } from '../../context/ToastContext';
import { allocationService } from '../../services/allocationService';
import {
  AllocationSuggestion,
  UnmatchedRequestNotice,
} from '../../types';
import { Button } from '../../components/common/Button';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { ConfirmModal } from '../../components/modals/ConfirmModal';

export function AllocationsPage() {
  const { showToast } = useToast();
  const [suggestions, setSuggestions] = useState<AllocationSuggestion[]>([]);
  const [unmatched, setUnmatched] = useState<UnmatchedRequestNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AllocationSuggestion | null>(null);
  const [allocating, setAllocating] = useState(false);

  const loadAllocations = async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await allocationService.getOverview();
      setSuggestions(overview.suggestions);
      setUnmatched(overview.unmatched);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load allocation suggestions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllocations();
  }, []);

  const handleConfirmAllocation = async () => {
    if (!selected) return;
    setAllocating(true);
    try {
      await allocationService.executeAllocation(selected);
      showToast(
        appConfig.isMockData ? 'Allocated locally (Demo Mode)' : 'Allocation queued',
        `${selected.suggestedAllocation} ${selected.unit} · ${selected.itemName} assigned to ${selected.shelterName}`,
        'success',
      );
      setSelected(null);
      await loadAllocations();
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
      <div>
        <h1 className="font-editorial text-3xl text-[#263D32]">Smart donation allocation</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#5F645E]">
          Matches inventory batches to shelter requests using normalized item names and
          strictly compatible units. Incompatible units are never auto-matched.
          {appConfig.isMockData
            ? ' Currently previewing locally in Demo Mode.'
            : ' Execution runs atomically inside AWS Lambda and DynamoDB.'}
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAllocations} />
      ) : (
        <>
          {suggestions.length === 0 ? (
            <EmptyState
              title="No exact item matches available"
              description="Either all matching requests are fulfilled or open requests require items/units not currently in stock."
              icon={<GitMerge className="h-5 w-5" />}
            />
          ) : (
            <section className="space-y-4">
              <h2 className="font-editorial text-xl text-[#263D32]">
                Matched allocation suggestions ({suggestions.length})
              </h2>
              {suggestions.map((sug) => {
                const fillPct = Math.min(
                  100,
                  Math.round(
                    ((sug.quantityAlreadyAllocated + sug.suggestedAllocation) /
                      sug.quantityRequired) *
                      100,
                  ),
                );
                const currentPct = Math.min(
                  100,
                  Math.round((sug.quantityAlreadyAllocated / sug.quantityRequired) * 100),
                );

                return (
                  <div
                    key={sug.id}
                    className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5F645E]">
                          <span className="font-mono text-[#263D32]">{sug.requestId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{sug.category}</span>
                          <span aria-hidden="true">·</span>
                          <StatusText value={sug.urgency} />
                          <span aria-hidden="true">·</span>
                          <span>{sug.matchScoreNote}</span>
                        </div>
                        <h3 className="font-editorial text-xl text-[#263D32]">
                          {sug.shelterName} — {sug.itemName}
                        </h3>
                        <p className="text-sm text-[#4D524C]">
                          Needs{' '}
                          <span className="font-mono font-medium text-[#292D29] tabular-nums">
                            {sug.remainingShelterNeed} {sug.unit}
                          </span>{' '}
                          more ({sug.quantityRequired} {sug.unit} total required).
                        </p>
                      </div>

                      <Button
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                        onClick={() => setSelected(sug)}
                      >
                        Allocate {sug.suggestedAllocation} {sug.unit}
                      </Button>
                    </div>

                    <div className="mt-5">
                      <div className="mb-1.5 flex items-center justify-between text-xs text-[#5F645E]">
                        <span>Projected shelter fulfilment</span>
                        <span className="font-mono text-[#263D32] tabular-nums">{fillPct}%</span>
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#E7E5DF]">
                        <div className="bg-[#263D32]" style={{ width: `${currentPct}%` }} />
                        <div
                          className="bg-[#D99A61]"
                          style={{ width: `${Math.max(0, fillPct - currentPct)}%` }}
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[#5F645E]">
                        <span>
                          Already allocated:{' '}
                          <span className="font-mono tabular-nums">
                            {sug.quantityAlreadyAllocated} {sug.unit}
                          </span>
                        </span>
                        <span>
                          Suggested:{' '}
                          <span className="font-mono tabular-nums">
                            {sug.suggestedAllocation} {sug.unit}
                          </span>
                        </span>
                        <span>
                          Remaining shelter need after match:{' '}
                          <span className="font-mono tabular-nums">
                            {Math.max(0, sug.remainingShelterNeed - sug.suggestedAllocation)}{' '}
                            {sug.unit}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#E7E5DF] pt-4 text-xs sm:grid-cols-3">
                      <div>
                        <p className="text-[#737871]">Matched inventory batch</p>
                        <p className="mt-0.5 font-medium text-[#292D29]">
                          <span className="font-mono text-[#263D32]">{sug.sourceInventoryId}</span> ·{' '}
                          {sug.sourceCentreName}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#737871]">Available matching stock</p>
                        <p className="mt-0.5 font-mono font-medium text-[#292D29] tabular-nums">
                          {sug.availableMatchingStock} {sug.unit}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#737871]">Remaining centre inventory</p>
                        <p className="mt-0.5 font-mono font-medium text-[#263D32] tabular-nums">
                          {sug.remainingCentreInventory} {sug.unit}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {unmatched.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-editorial text-xl text-[#263D32]">
                Requests awaiting matching stock ({unmatched.length})
              </h2>
              <div className="divide-y divide-[#E7E5DF] border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm">
                {unmatched.map((u) => (
                  <div
                    key={u.requestId}
                    className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F645E]">
                        <span className="font-mono text-[#263D32]">{u.requestId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{u.category}</span>
                        <span aria-hidden="true">·</span>
                        <StatusText value={u.urgency} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#292D29]">
                        {u.shelterName} — {u.remainingShelterNeed} {u.unit} · {u.itemName}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs">
                      {u.reason === 'unit_mismatch' ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#9B2C2C]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          Unit mismatch (stock logged in {u.conflictingUnits?.join(', ')})
                        </span>
                      ) : (
                        <span className="text-[#737871]">No matching inventory available</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        onConfirm={handleConfirmAllocation}
        loading={allocating}
        title={appConfig.isMockData ? 'Confirm allocation (Demo Mode)' : 'Confirm allocation'}
        description={
          selected
            ? `Assign ${selected.suggestedAllocation} ${selected.unit} of ${selected.itemName} from batch ${selected.sourceInventoryId} to ${selected.shelterName} (${selected.requestId})? ${
                appConfig.isMockData
                  ? 'This updates local Demo Mode state only and is not saved to AWS.'
                  : 'A pickup assignment will be queued on AWS.'
              }`
            : ''
        }
        confirmLabel="Confirm allocation"
      />
    </div>
  );
}
