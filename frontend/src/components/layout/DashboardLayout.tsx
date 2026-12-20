import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { appConfig, ROLE_HOME_ROUTES, ROLE_LABELS } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { analyticsService } from '../../services/analyticsService';
import { DashboardNotification, UserRole } from '../../types';
import { classNames } from '../../utils/format';
import { EnvironmentBadge } from '../common/EnvironmentBadge';
import { Logo } from '../common/Logo';

interface NavTab {
  label: string;
  to: string;
  end?: boolean;
}

const ROLE_NAV_TABS: Record<UserRole, NavTab[]> = {
  [UserRole.VOLUNTEER]: [
    { label: 'Mission Board', to: '/volunteer', end: true },
    { label: 'Open Routes', to: '/volunteer/pickups' },
    { label: 'My Runs', to: '/volunteer/my-pickups' },
    { label: 'Active Transit', to: '/volunteer/deliveries' },
    { label: 'Completed', to: '/volunteer/completed' },
  ],
  [UserRole.SHELTER]: [
    { label: 'Needs Desk', to: '/shelter', end: true },
    { label: 'Requirements', to: '/shelter/requirements' },
    { label: 'Incoming', to: '/shelter/deliveries' },
    { label: 'Confirm Receipt', to: '/shelter/confirm-receipt' },
    { label: 'Impact', to: '/shelter/impact' },
  ],
  [UserRole.COLLECTION_CENTRE]: [
    { label: 'Resource Hub', to: '/centre', end: true },
    { label: 'Inventory', to: '/centre/inventory' },
    { label: 'Matching', to: '/centre/allocations' },
    { label: 'Dispatch', to: '/centre/pickups' },
    { label: 'Impact', to: '/centre/impact' },
  ],
};

const PROFILE_ROUTES: Record<UserRole, string> = {
  [UserRole.VOLUNTEER]: '/volunteer/profile',
  [UserRole.SHELTER]: '/shelter/profile',
  [UserRole.COLLECTION_CENTRE]: '/centre/profile',
};

/**
 * Editorial full-width top-bar operational shell replacing the generic admin sidebar.
 * Each role gets concise workspace tabs tailored to its domain language while preserving
 * all existing routes, auth guards, environment honesty, and mobile accessibility.
 */
export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<DashboardNotification[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    analyticsService.listNotifications(user.role).then(setNotifications).catch(() => {});
  }, [user, location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  const navTabs = ROLE_NAV_TABS[user.role];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const homeRoute = ROLE_HOME_ROUTES[user.role];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleMarkRead = () => {
    analyticsService.markAllNotificationsRead(user.role);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F2E9] text-[#292D29]">
      {/* Top Operational Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E7E5DF] bg-[#FCFBF7]/96 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Brand + Role Home */}
          <div className="flex min-w-0 items-center gap-4 shrink-0">
            <Link to={homeRoute} className="shrink-0 whitespace-nowrap" aria-label={`${ROLE_LABELS[user.role]} home`}>
              <Logo />
            </Link>
            <span className="hidden h-4 w-px bg-[#D5D2C9] xl:block" aria-hidden="true" />
            <span className="hidden text-xs font-medium text-[#718B73] xl:inline whitespace-nowrap">
              {ROLE_LABELS[user.role]}
            </span>
          </div>

          {/* Horizontal Contextual Workspace Tabs */}
          <nav
            aria-label="Workspace navigation"
            className="hidden h-full items-center gap-6 lg:flex"
          >
            {navTabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  classNames(
                    'relative flex h-full items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors',
                    isActive
                      ? 'text-[#263D32]'
                      : 'text-[#5F645E] hover:text-[#263D32]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{tab.label}</span>
                    {isActive && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#263D32]"
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2.5 shrink-0">
            <EnvironmentBadge compact className="hidden sm:inline-flex" />

            {/* Notifications popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#E7E5DF] bg-[#FCFBF7] text-[#292D29] transition-colors hover:bg-[#F6F2E9]"
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#D99A61]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 border border-[#E7E5DF] bg-[#FCFBF7] shadow-sm rounded-sm z-50">
                  <div className="flex items-center justify-between border-b border-[#E7E5DF] px-4 py-2.5">
                    <span className="text-xs font-semibold text-[#292D29]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkRead}
                        className="text-xs text-[#263D32] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E7E5DF]">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs leading-relaxed text-[#5F645E]">
                        {appConfig.isMockData
                          ? 'No live alerts in Demo Mode. Real-time notifications will appear once connected to AWS.'
                          : 'No notifications right now.'}
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={classNames(
                            'px-4 py-3',
                            !n.read && 'bg-[#F6F2E9]/60',
                          )}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-xs font-semibold text-[#292D29]">{n.title}</p>
                            <span className="shrink-0 font-mono text-[10px] text-[#737871]">
                              {n.timeLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#5F645E]">{n.detail}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-sm border border-[#E7E5DF] bg-[#FCFBF7] px-2.5 py-1.5 text-sm text-[#292D29] transition-colors hover:bg-[#F6F2E9]"
                aria-expanded={profileOpen}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-[#263D32] text-[11px] font-medium text-[#FCFBF7]">
                  {user.fullName
                    .split(' ')
                    .map((s) => s[0])
                    .slice(0, 2)
                    .join('')}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-medium md:inline">
                  {user.fullName.split(' ')[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5F645E]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 border border-[#E7E5DF] bg-[#FCFBF7] shadow-sm rounded-sm z-50 py-1">
                  <div className="border-b border-[#E7E5DF] px-4 py-2.5">
                    <p className="truncate text-xs font-semibold text-[#292D29]">{user.fullName}</p>
                    <p className="truncate text-[11px] text-[#5F645E]">
                      {user.organizationName || ROLE_LABELS[user.role]}
                    </p>
                  </div>
                  <Link
                    to={PROFILE_ROUTES[user.role]}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs text-[#292D29] hover:bg-[#F6F2E9]"
                  >
                    <User className="h-3.5 w-3.5 text-[#5F645E]" />
                    Account profile
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs text-[#5F645E] hover:bg-[#F6F2E9]"
                  >
                    Public home
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-[#9B2C2C] hover:bg-[#F6F2E9]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#E7E5DF] text-[#292D29] lg:hidden"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Tab Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile workspace navigation"
            className="border-t border-[#E7E5DF] bg-[#FCFBF7] px-4 py-3 lg:hidden"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#E7E5DF] pb-2.5">
              <span className="text-xs font-medium text-[#718B73]">{ROLE_LABELS[user.role]}</span>
              <EnvironmentBadge compact />
            </div>
            <div className="flex flex-col gap-1">
              {navTabs.map((tab) => (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    classNames(
                      'flex min-h-[44px] items-center rounded-sm px-3 text-sm font-medium',
                      isActive
                        ? 'bg-[#263D32] text-[#FCFBF7]'
                        : 'text-[#292D29] hover:bg-[#F6F2E9]',
                    )
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
              <NavLink
                to={PROFILE_ROUTES[user.role]}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-sm px-3 text-sm font-medium text-[#5F645E] hover:bg-[#F6F2E9]"
              >
                Account profile
              </NavLink>
            </div>
          </nav>
        )}
      </header>

      {/* Offline banner */}
      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-[#D99A61]/40 bg-[#F6F2E9] px-4 py-2 text-xs font-medium text-[#9A5B22]"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>You appear to be offline. Live API requests will pause until connection returns.</span>
        </div>
      )}

      {/* Main Content Canvas */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        {children}
      </main>

      {/* Quiet Editorial Workspace Footer */}
      <footer className="border-t border-[#E7E5DF] bg-[#FCFBF7]/70">
        <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-[#737871] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>Blanket Run · {ROLE_LABELS[user.role]} workspace</span>
          <span>
            {appConfig.isMockData
              ? 'Demo Mode — changes update local browser state only'
              : 'Connected to AWS API Gateway'}
          </span>
        </div>
      </footer>
    </div>
  );
}
