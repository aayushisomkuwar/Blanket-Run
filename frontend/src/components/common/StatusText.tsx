import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Package,
  Truck,
} from 'lucide-react';
import { classNames } from '../../utils/format';

interface StatusTextProps {
  value: string;
  className?: string;
}

/**
 * Unboxed typographic status label paired with semantic icon and color.
 * Deliberately avoids rounded pill/capsule enclosures for clean editorial clarity.
 */
export function StatusText({ value, className }: StatusTextProps) {
  const normalized = value.toLowerCase();

  let colorClass = 'text-[#5F645E]';
  let Icon = Clock;

  if (normalized === 'critical') {
    colorClass = 'text-[#9B2C2C] font-semibold';
    Icon = AlertTriangle;
  } else if (normalized === 'high') {
    colorClass = 'text-[#A85F24] font-medium';
    Icon = AlertTriangle;
  } else if (normalized === 'medium') {
    colorClass = 'text-[#5F645E] font-medium';
    Icon = Clock;
  } else if (normalized === 'normal') {
    colorClass = 'text-[#718B73] font-medium';
    Icon = Clock;
  } else if (
    normalized === 'fulfilled' ||
    normalized === 'receipt confirmed' ||
    normalized === 'available' ||
    normalized === 'completed'
  ) {
    colorClass = 'text-[#263D32] font-medium';
    Icon = CheckCircle2;
  } else if (normalized === 'in transit' || normalized === 'delivered') {
    colorClass = 'text-[#314E40] font-medium';
    Icon = Truck;
  } else if (
    normalized === 'partially allocated' ||
    normalized === 'partially fulfilled' ||
    normalized === 'claimed' ||
    normalized === 'collected'
  ) {
    colorClass = 'text-[#9A5B22] font-medium';
    Icon = Package;
  } else if (normalized === 'fully allocated' || normalized === 'pending') {
    colorClass = 'text-[#5F645E] font-medium';
    Icon = Clock;
  }

  return (
    <span className={classNames('inline-flex items-center gap-1.5 text-xs whitespace-nowrap', colorClass, className)}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{value}</span>
    </span>
  );
}
