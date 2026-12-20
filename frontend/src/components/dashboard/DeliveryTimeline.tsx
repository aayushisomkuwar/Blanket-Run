import React from 'react';
import { Check } from 'lucide-react';
import { DELIVERY_STAGES_ORDER, DeliveryRecord } from '../../types';
import { classNames } from '../../utils/format';

interface DeliveryTimelineProps {
  delivery: DeliveryRecord;
}

/**
 * Five-stage delivery tracking timeline:
 * Horizontal on desktop (md+), vertical on mobile.
 */
export function DeliveryTimeline({ delivery }: DeliveryTimelineProps) {
  const currentIdx = DELIVERY_STAGES_ORDER.indexOf(delivery.currentStage);

  return (
    <div aria-label={`Delivery timeline for ${delivery.id}`}>
      {/* Desktop Horizontal Timeline */}
      <ol className="hidden md:grid md:grid-cols-5 md:gap-2">
        {DELIVERY_STAGES_ORDER.map((stage, idx) => {
          const event = delivery.timeline.find((e) => e.stage === stage);
          const isCompleted = idx < currentIdx || (idx === currentIdx && idx === DELIVERY_STAGES_ORDER.length - 1);
          const isCurrent = idx === currentIdx && !isCompleted;

          return (
            <li key={stage} className="relative flex flex-col">
              <div className="flex items-center">
                <div
                  className={classNames(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-mono transition-colors',
                    isCompleted
                      ? 'border-[#263D32] bg-[#263D32] text-[#FCFBF7]'
                      : isCurrent
                        ? 'border-[#D99A61] bg-[#FCFBF7] text-[#263D32] ring-4 ring-[#D99A61]/20 font-semibold'
                        : 'border-[#D5D2C9] bg-[#FCFBF7] text-[#737871]',
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </div>
                {idx < DELIVERY_STAGES_ORDER.length - 1 && (
                  <div
                    className={classNames(
                      'mx-2 h-px flex-1',
                      idx < currentIdx ? 'bg-[#263D32]' : 'bg-[#D5D2C9]',
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="mt-3 pr-2">
                <p
                  className={classNames(
                    'text-xs font-medium',
                    isCompleted || isCurrent ? 'text-[#263D32]' : 'text-[#737871]',
                  )}
                >
                  {stage}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#5F645E] tabular-nums">
                  {event?.timestamp || 'Pending'}
                </p>
                {event?.note && (
                  <p className="mt-1 text-[11px] leading-snug text-[#737871]">
                    {event.note}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Mobile Vertical Timeline */}
      <ol className="space-y-4 md:hidden">
        {DELIVERY_STAGES_ORDER.map((stage, idx) => {
          const event = delivery.timeline.find((e) => e.stage === stage);
          const isCompleted = idx < currentIdx || (idx === currentIdx && idx === DELIVERY_STAGES_ORDER.length - 1);
          const isCurrent = idx === currentIdx && !isCompleted;

          return (
            <li key={stage} className="relative flex gap-3.5">
              <div className="flex flex-col items-center">
                <div
                  className={classNames(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-mono',
                    isCompleted
                      ? 'border-[#263D32] bg-[#263D32] text-[#FCFBF7]'
                      : isCurrent
                        ? 'border-[#D99A61] bg-[#FCFBF7] text-[#263D32] ring-2 ring-[#D99A61]/25 font-semibold'
                        : 'border-[#D5D2C9] bg-[#FCFBF7] text-[#737871]',
                  )}
                >
                  {isCompleted ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                </div>
                {idx < DELIVERY_STAGES_ORDER.length - 1 && (
                  <div
                    className={classNames(
                      'mt-1 w-px flex-1 min-h-[24px]',
                      idx < currentIdx ? 'bg-[#263D32]' : 'bg-[#D5D2C9]',
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="pb-2">
                <p
                  className={classNames(
                    'text-sm font-medium',
                    isCompleted || isCurrent ? 'text-[#263D32]' : 'text-[#737871]',
                  )}
                >
                  {stage}
                </p>
                <p className="font-mono text-xs text-[#5F645E] tabular-nums">
                  {event?.timestamp || 'Pending'}
                </p>
                {event?.note && (
                  <p className="mt-1 text-xs text-[#737871]">{event.note}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
