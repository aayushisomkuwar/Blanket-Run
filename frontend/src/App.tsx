import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { UserRole } from './types';

import { LandingPage } from './pages/Landing/LandingPage';
import { LoginPage } from './pages/Auth/LoginPage';
import { SignupPage } from './pages/Auth/SignupPage';
import { ForgotPasswordPage } from './pages/Auth/ForgotPasswordPage';

import { CollectionOverviewPage } from './pages/CollectionCentre/CollectionOverviewPage';
import { InventoryPage } from './pages/CollectionCentre/InventoryPage';
import { AllocationsPage } from './pages/CollectionCentre/AllocationsPage';
import { CentrePickupsPage } from './pages/CollectionCentre/CentrePickupsPage';

import { ShelterOverviewPage } from './pages/Shelter/ShelterOverviewPage';
import { ShelterRequirementsPage } from './pages/Shelter/ShelterRequirementsPage';
import { IncomingDeliveriesPage } from './pages/Shelter/IncomingDeliveriesPage';
import { ConfirmReceiptPage } from './pages/Shelter/ConfirmReceiptPage';

import { VolunteerOverviewPage } from './pages/Volunteer/VolunteerOverviewPage';
import { AvailablePickupsPage } from './pages/Volunteer/AvailablePickupsPage';
import { MyPickupsPage } from './pages/Volunteer/MyPickupsPage';
import { DeliveriesPage } from './pages/Volunteer/DeliveriesPage';

import { ImpactAnalyticsPage } from './pages/Analytics/ImpactAnalyticsPage';
import { ProfilePage } from './pages/Shared/ProfilePage';
import { NotFoundPage } from './pages/Shared/NotFoundPage';

function RoleShell({
  roles,
  children,
}: {
  roles: UserRole[];
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={roles}>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/impact" element={<Navigate to="/#our-impact" replace />} />

            {/* Collection Centre workspace */}
            <Route
              path="/centre"
              element={
                <RoleShell roles={[UserRole.COLLECTION_CENTRE]}>
                  <CollectionOverviewPage />
                </RoleShell>
              }
            />
            <Route
              path="/centre/inventory"
              element={
                <RoleShell roles={[UserRole.COLLECTION_CENTRE]}>
                  <InventoryPage />
                </RoleShell>
              }
            />
            <Route
              path="/centre/donations"
              element={
                <RoleShell roles={[UserRole.COLLECTION_CENTRE]}>
                  <InventoryPage defaultOpenAdd />
                </RoleShell>
              }
            />
            <Route
              path="/centre/allocations"
              element={
                <RoleShell roles={[UserRole.COLLECTION_CENTRE]}>
                  <AllocationsPage />
                </RoleShell>
              }
            />
            <Route
              path="/centre/pickups"
              element={
                <RoleShell roles={[UserRole.COLLECTION_CENTRE]}>
                  <CentrePickupsPage />
                </RoleShell>
              }
            />
            <Route
              path="/centre/impact"
              element={
                <RoleShell roles={[UserRole.COLLECTION_CENTRE]}>
                  <ImpactAnalyticsPage />
                </RoleShell>
              }
            />
            <Route
              path="/centre/profile"
              element={
                <RoleShell roles={[UserRole.COLLECTION_CENTRE]}>
                  <ProfilePage />
                </RoleShell>
              }
            />

            {/* Shelter workspace */}
            <Route
              path="/shelter"
              element={
                <RoleShell roles={[UserRole.SHELTER]}>
                  <ShelterOverviewPage />
                </RoleShell>
              }
            />
            <Route
              path="/shelter/requirements"
              element={
                <RoleShell roles={[UserRole.SHELTER]}>
                  <ShelterRequirementsPage />
                </RoleShell>
              }
            />
            <Route
              path="/shelter/deliveries"
              element={
                <RoleShell roles={[UserRole.SHELTER]}>
                  <IncomingDeliveriesPage />
                </RoleShell>
              }
            />
            <Route
              path="/shelter/confirm-receipt"
              element={
                <RoleShell roles={[UserRole.SHELTER]}>
                  <ConfirmReceiptPage />
                </RoleShell>
              }
            />
            <Route
              path="/shelter/impact"
              element={
                <RoleShell roles={[UserRole.SHELTER]}>
                  <ImpactAnalyticsPage />
                </RoleShell>
              }
            />
            <Route
              path="/shelter/profile"
              element={
                <RoleShell roles={[UserRole.SHELTER]}>
                  <ProfilePage />
                </RoleShell>
              }
            />

            {/* Volunteer workspace */}
            <Route
              path="/volunteer"
              element={
                <RoleShell roles={[UserRole.VOLUNTEER]}>
                  <VolunteerOverviewPage />
                </RoleShell>
              }
            />
            <Route
              path="/volunteer/pickups"
              element={
                <RoleShell roles={[UserRole.VOLUNTEER]}>
                  <AvailablePickupsPage />
                </RoleShell>
              }
            />
            <Route
              path="/volunteer/my-pickups"
              element={
                <RoleShell roles={[UserRole.VOLUNTEER]}>
                  <MyPickupsPage />
                </RoleShell>
              }
            />
            <Route
              path="/volunteer/deliveries"
              element={
                <RoleShell roles={[UserRole.VOLUNTEER]}>
                  <DeliveriesPage />
                </RoleShell>
              }
            />
            <Route
              path="/volunteer/completed"
              element={
                <RoleShell roles={[UserRole.VOLUNTEER]}>
                  <DeliveriesPage completedOnly />
                </RoleShell>
              }
            />
            <Route
              path="/volunteer/profile"
              element={
                <RoleShell roles={[UserRole.VOLUNTEER]}>
                  <ProfilePage />
                </RoleShell>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
