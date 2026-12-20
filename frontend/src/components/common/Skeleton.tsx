import React from 'react';
import { classNames } from '../../utils/format';

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={classNames('animate-pulse rounded-sm bg-[#E7E5DF]', className)}
    />
  );
}

export function StatGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm">
          <SkeletonBlock className="h-3 w-28" />
          <SkeletonBlock className="mt-3 h-7 w-20" />
          <SkeletonBlock className="mt-2 h-3 w-36" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <div className="border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm overflow-hidden">
      <div className="border-b border-[#E7E5DF] bg-[#F6F2E9]/60 px-4 py-3 flex gap-4">
        {Array.from({ length: columns }).map((_, idx) => (
          <SkeletonBlock key={idx} className="h-3 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-[#E7E5DF]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-4 py-3.5 flex gap-4">
            {Array.from({ length: columns }).map((_, cIdx) => (
              <SkeletonBlock key={cIdx} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
