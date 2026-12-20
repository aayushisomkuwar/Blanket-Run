import React from 'react';
import { ArrowRight } from 'lucide-react';
import { classNames } from '../../utils/format';

interface RouteSchematicProps {
  originName: string;
  originDetail?: string;
  destinationName: string;
  destinationDetail?: string;
  distanceKm?: number;
  compact?: boolean;
  className?: string;
}

/**
 * Clean editorial origin-to-destination route indicator for logistics and dispatch cards.
 */
export function RouteSchematic({
  originName,
  originDetail,
  destinationName,
  destinationDetail,
  distanceKm,
  compact = false,
  className,
}: RouteSchematicProps) {
  return (
    <div
      className={classNames(
        'grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-[#718B73]">Pickup</p>
        <p className={classNames('truncate font-medium text-[#292D29]', compact ? 'text-xs' : 'text-sm')}>
          {originName}
        </p>
        {originDetail && (
          <p className="truncate text-xs text-[#5F645E]">{originDetail}</p>
        )}
      </div>

      <div className="flex items-center gap-2 sm:flex-col sm:gap-1 sm:px-2">
        <div className="flex items-center gap-1.5 text-[#718B73]">
          <span className="h-1.5 w-1.5 rounded-full border border-[#263D32] bg-[#FCFBF7]" aria-hidden="true" />
          <span className="h-px w-8 bg-[#C8C5BC] sm:w-12" aria-hidden="true" />
          <ArrowRight className="h-3.5 w-3.5 text-[#263D32]" aria-hidden="true" />
        </div>
        {distanceKm !== undefined && (
          <span className="font-mono text-[11px] text-[#5F645E] tabular-nums">
            {distanceKm} km
          </span>
        )}
      </div>

      <div className="min-w-0 sm:text-right">
        <p className="text-[11px] font-medium text-[#B26E2D]">Drop-off</p>
        <p className={classNames('truncate font-medium text-[#292D29]', compact ? 'text-xs' : 'text-sm')}>
          {destinationName}
        </p>
        {destinationDetail && (
          <p className="truncate text-xs text-[#5F645E]">{destinationDetail}</p>
        )}
      </div>
    </div>
  );
}
