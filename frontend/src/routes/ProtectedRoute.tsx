import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { Button } from '../components/common/Button';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

/**
 * Frontend route guard for UX convenience.
 * SECURITY: Backend Lambda / API Gateway MUST independently validate JWT identity and role claims.
 */
export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const homeRoute = ROLE_HOME_ROUTES[user.role];
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F2E9] px-4">
        <div className="w-full max-w-md border border-[#E7E5DF] bg-[#FCFBF7] p-8 text-center rounded-sm">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-sm bg-[#F6F2E9] text-[#9B2C2C]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-editorial text-2xl text-[#263D32]">Access restricted</h1>
          <p className="mt-2 text-sm text-[#5F645E]">
            Your current session is signed in as{' '}
            <span className="font-medium text-[#292D29]">{ROLE_LABELS[user.role]}</span>. This
            workspace requires a different role.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={() => navigate(homeRoute)}>Go to my dashboard</Button>
            <Button variant="secondary" onClick={() => navigate('/login')}>
              Switch account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
