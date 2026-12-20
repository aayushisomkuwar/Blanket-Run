import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME_ROUTES } from '../../config/env';

export function PublicNavbar() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardHref = user ? ROLE_HOME_ROUTES[user.role] : '/login';

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E5DF] bg-[#FCFBF7]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <Link to="/" className="shrink-0 whitespace-nowrap" aria-label="Blanket Run home">
          <Logo />
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-[#4D524C] md:flex"
        >
          <a
            href="/#how-it-works"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#263D32] hover:underline underline-offset-4"
          >
            How it works
          </a>
          <a
            href="/#our-impact"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#263D32] hover:underline underline-offset-4"
          >
            Our impact
          </a>
          <a
            href="/#about"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#263D32] hover:underline underline-offset-4"
          >
            About
          </a>
          <Link
            to={user ? dashboardHref : '/login'}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#263D32] hover:underline underline-offset-4"
          >
            {user ? 'Dashboard' : 'Login'}
          </Link>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden items-center md:flex shrink-0">
          <Link
            to={user ? dashboardHref : '/signup'}
            className="inline-flex min-h-[40px] items-center justify-center rounded-sm bg-[#263D32] px-4 py-2 text-sm font-medium text-[#FCFBF7] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1D3027]"
          >
            {user ? 'Open workspace' : 'Join the movement'}
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#E7E5DF] text-[#292D29] md:hidden"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E7E5DF] bg-[#FCFBF7] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-sm px-3 py-2.5 text-sm font-medium text-[#292D29] hover:bg-[#F6F2E9]"
            >
              How it works
            </a>
            <a
              href="/#our-impact"
              onClick={() => setMobileOpen(false)}
              className="rounded-sm px-3 py-2.5 text-sm font-medium text-[#292D29] hover:bg-[#F6F2E9]"
            >
              Our impact
            </a>
            <a
              href="/#about"
              onClick={() => setMobileOpen(false)}
              className="rounded-sm px-3 py-2.5 text-sm font-medium text-[#292D29] hover:bg-[#F6F2E9]"
            >
              About
            </a>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-sm px-3 py-2.5 text-sm font-medium text-[#292D29] hover:bg-[#F6F2E9]"
            >
              Login
            </Link>
            <div className="pt-2">
              <Link
                to="/signup"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-sm bg-[#263D32] px-4 py-2 text-sm font-medium text-[#FCFBF7]"
              >
                Join the movement
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
