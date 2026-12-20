import React, { useEffect, useState } from 'react';
import { pickupService } from '../../services/pickupService';
import { PickupAssignment } from '../../types';
import { formatDeadline } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';

export function CentrePickupsPage() {
  const [pickups, setPickups] = useState<PickupAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPickups = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await pickupService.listPickups();
      setPickups(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pickup schedule.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPickups();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-[#263D32]">Scheduled pickups</h1>
        <p className="mt-1 text-sm text-[#5F645E]">
          Monitor volunteer handoffs leaving your collection centre for partner shelters.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadPickups} />
      ) : pickups.length === 0 ? (
        <EmptyState
          title="No scheduled pickups yet"
          description="Once an inventory batch is allocated to a shelter, a pickup assignment will appear here."
        />
      ) : (
        <div className="border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E5DF] bg-[#F6F2E9]/60 text-xs font-medium text-[#5F645E]">
                  <th className="px-4 py-3">Pickup ID</th>
                  <th className="px-4 py-3">Destination shelter</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Volunteer</th>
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
                      <p className="font-medium text-[#292D29]">{p.shelterName}</p>
                      <p className="text-xs text-[#737871]">{p.shelterAddress}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs tabular-nums text-[#292D29]">
                        {p.quantity} {p.unit} · {p.itemName}
                      </p>
                      <p className="text-[11px] text-[#737871]">{p.category}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5F645E]">
                      {p.claimedByName || 'Unassigned'}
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
