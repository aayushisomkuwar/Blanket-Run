import React, { useEffect, useState } from 'react';
import { analyticsService, RoleDashboardStats } from '../../services/analyticsService';
import { UserRole } from '../../types';

interface RoleStatsStripProps {
  role: UserRole;
  /**
   * Set to true while the parent page is (re)loading its own data. The strip fetches again
   * each time this flips back to false, so the numbers refresh after claims, allocations, etc.
   */
  paused?: boolean;
}

/**
 * A quiet one-line summary of the role's dashboard numbers.
 * In API mode these come from GET /dashboard/stats (calculated by the backend);
 * in demo mode they come from the local sample data.
 * If the request fails the strip simply hides itself: the page below still shows its own data.
 */
export function RoleStatsStrip({ role, paused = false }: RoleStatsStripProps) {
  const [stats, setStats] = useState<RoleDashboardStats | null>(null);

  useEffect(() => {
    if (paused) return;
    let cancelled = false;
    analyticsService
      .getRoleDashboardStats(role)
      .then((res) => {
        if (!cancelled) setStats(res);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [role, paused]);

  if (!stats || stats.cards.length === 0) return null;

  return (
    <section
      aria-label="Dashboard statistics"
      className="border border-[#E7E5DF] bg-[#FCFBF7] px-5 py-3.5 rounded-sm"
    >
      <dl className="flex flex-wrap items-baseline gap-x-7 gap-y-2.5">
        {stats.cards.map((card) => (
          <div key={card.label} className="flex items-baseline gap-2" title={card.subtitle}>
            <dd className="font-mono text-base font-medium text-[#263D32] tabular-nums">
              {card.value.toLocaleString()}
            </dd>
            <dt className="text-xs text-[#5F645E]">{card.label}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[11px] text-[#737871]">
        {stats.dataSource === 'aws' ? 'Live totals from AWS' : 'Sample totals (Demo Mode)'}
      </p>
    </section>
  );
}
