import React, { useState } from 'react';
import { appConfig, ROLE_LABELS } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { EnvironmentBadge } from '../../components/common/EnvironmentBadge';
import { Input } from '../../components/common/Input';

export function ProfilePage() {
  const { user, updateLocalProfile } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [organizationName, setOrganizationName] = useState(user?.organizationName || '');
  const [location, setLocation] = useState(user?.location || '');
  const [contactNumber, setContactNumber] = useState(user?.contactNumber || '');

  if (!user) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateLocalProfile({
      fullName: fullName.trim() || user.fullName,
      organizationName: organizationName.trim() || undefined,
      location: location.trim() || user.location,
      contactNumber: contactNumber.trim() || user.contactNumber,
    });
    showToast(
      'Profile updated',
      appConfig.isMockData
        ? 'Updated locally for this demo session.'
        : 'Updated on this screen for this session only. The backend has no profile-update endpoint yet, so nothing was saved to AWS.',
      'success',
    );
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-[#263D32]">Account profile</h1>
        <p className="mt-1 text-sm text-[#5F645E]">
          Review your contact information and assigned workspace role.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5 border border-[#E7E5DF] bg-[#FCFBF7] p-6 rounded-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            label="Email address"
            value={user.email}
            disabled
            hint="Managed by your authentication provider"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Role"
            value={ROLE_LABELS[user.role]}
            disabled
            hint="Validated server-side via Cognito / API Gateway"
          />
          <Input
            label="Organization"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Optional for volunteers"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />
          <Input
            label="Contact number"
            value={contactNumber}
            onChange={(e) => setContactNumber(e.target.value)}
            required
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit">Save profile</Button>
        </div>
      </form>

      <section className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm text-xs text-[#5F645E]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans text-xs font-semibold text-[#292D29]">
            Environment integration mode
          </h2>
          <EnvironmentBadge />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div>
            <span className="text-[#737871]">Auth adapter:</span>{' '}
            <span className="font-mono text-[#263D32]">{appConfig.authMode}</span>
          </div>
          <div>
            <span className="text-[#737871]">Data adapter:</span>{' '}
            <span className="font-mono text-[#263D32]">{appConfig.dataMode}</span>
          </div>
          <div>
            <span className="text-[#737871]">API Gateway:</span>{' '}
            <span className="font-mono text-[#263D32]">
              {appConfig.apiBaseUrl ? 'Configured' : 'Not set (mock)'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
