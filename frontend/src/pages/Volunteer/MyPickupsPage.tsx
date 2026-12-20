import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { pickupService } from '../../services/pickupService';
import { PickupAssignment } from '../../types';
import { formatDeadline } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';

export function MyPickupsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pickups, setPickups] = useState<PickupAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPickups = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await pickupService.listPickups();
      setPickups(data.filter((p) => p.claimedById === user?.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your claimed pickups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPickups();
  }, [user?.id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#263D32]">My pickups</h1>
          <p className="mt-1 text-sm text-[#5F645E]">
            All assignments claimed under your volunteer account.
          </p>
        </div>
        <Link
          to="/volunteer/deliveries"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#263D32] hover:underline"
        >
          Update delivery progress <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <TableSkeleton rows={4} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadPickups} />
      ) : pickups.length === 0 ? (
        <EmptyState
          title="No pickups claimed yet"
          description="Browse open pickup routes and claim an assignment when you are ready to drive."
          actionLabel="Browse pickups"
          onAction={() => navigate('/volunteer/pickups')}
        />
      ) : (
        <div className="border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E5DF] bg-[#F6F2E9]/60 text-xs font-medium text-[#5F645E]">
                  <th className="px-4 py-3">Pickup ID</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DF]">
                {pickups.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F6F2E9]/35">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-[#263D32]">
                      {p.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#292D29]">
                        {p.collectionCentreName} → {p.shelterName}
                      </p>
                      <p className="text-xs text-[#737871]">{p.location}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs tabular-nums text-[#292D29]">
                        {p.quantity} {p.unit} · {p.itemName}
                      </p>
                      <p className="text-[11px] text-[#737871]">{p.category}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5F645E] tabular-nums">
                      {formatDeadline(p.pickupDeadline)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText value={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
