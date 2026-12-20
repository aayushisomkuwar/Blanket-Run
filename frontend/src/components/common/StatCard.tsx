import React from 'react';
import { classNames } from '../../utils/format';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  className?: string;
}

export function StatCard({ label, value, subtitle, className }: StatCardProps) {
  return (
    <div
      className={classNames(
        'border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm',
        className,
      )}
    >
      <p className="text-xs font-medium text-[#5F645E]">{label}</p>
      <p className="mt-2 font-mono text-2xl font-medium tracking-tight text-[#263D32] tabular-nums">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      {subtitle && (
        <p className="mt-1.5 text-xs text-[#737871]">{subtitle}</p>
      )}
    </div>
  );
}
