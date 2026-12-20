import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { analyticsService } from '../../services/analyticsService';
import { AnalyticsData } from '../../types';
import { StatCard } from '../../components/common/StatCard';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonBlock, StatGridSkeleton } from '../../components/common/Skeleton';
import {
  AllocationProgressChart,
  CategoryDistributionChart,
  DeliveryCompletionChart,
  MonthlyTrendsChart,
} from '../../components/charts/ImpactCharts';

export function ImpactAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyticsService.getImpactAnalytics();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load impact analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#263D32]">Impact analytics</h1>
          <p className="mt-1 text-sm text-[#5F645E]">
            Aggregated across all donation categories, custom items, and active deliveries.
          </p>
        </div>
        {data && (
          <p className="font-mono text-xs text-[#5F645E]">{data.periodLabel}</p>
        )}
      </div>

      {data?.dataSource === 'demo' && (
        <div className="flex items-start gap-2.5 border border-[#D99A61]/45 bg-[#FCFBF7] px-4 py-3 text-xs text-[#4D524C] rounded-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B26E2D]" aria-hidden="true" />
          <p>
            <strong className="font-semibold text-[#292D29]">Demo Mode data:</strong>{' '}
            Metrics and charts are computed directly from the current local development
            records — no fabricated headline impact totals are shown. Connect{' '}
            <span className="font-mono">GET /analytics/impact</span> for live AWS data.
          </p>
        </div>
      )}

      {loading ? (
        <>
          <StatGridSkeleton count={8} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SkeletonBlock className="h-80 w-full" />
            <SkeletonBlock className="h-80 w-full" />
          </div>
        </>
      ) : error ? (
        <ErrorState message={error} onRetry={loadAnalytics} />
      ) : data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Registered batches" value={data.totalBatches} subtitle="Active donation records" />
            <StatCard label="Total units registered" value={data.totalUnitsCollected} subtitle="Combined across units" />
            <StatCard label="Total units allocated" value={data.totalUnitsAllocated} subtitle="Matched to shelter requests" />
            <StatCard label="Distinct item types" value={data.distinctItemTypes} subtitle="Including custom items" />
            <StatCard label="Active categories" value={data.activeCategories} subtitle="Out of 6 supported categories" />
            <StatCard label="Active pickups" value={data.activePickups} subtitle="Claimed or in transit" />
            <StatCard label="Confirmed deliveries" value={data.confirmedDeliveries} subtitle="Receipt confirmed by shelter" />
            <StatCard label="Shelters with requests" value={data.sheltersWithRequests} subtitle="Participating shelters" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MonthlyTrendsChart data={data.monthlyTrends} />
            <CategoryDistributionChart data={data.categoryDistribution} />
            <DeliveryCompletionChart data={data.deliveryBreakdown} />
            <AllocationProgressChart data={data.allocationProgress} />
          </div>
        </>
      ) : null}
    </div>
  );
}
