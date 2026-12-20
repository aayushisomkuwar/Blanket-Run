import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F2E9] px-4 text-center">
      <Logo />
      <p className="mt-8 font-mono text-xs text-[#D99A61]">404</p>
      <h1 className="mt-2 font-editorial text-3xl text-[#263D32]">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#5F645E]">
        The page you are looking for may have moved or does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-[42px] items-center justify-center rounded-sm bg-[#263D32] px-5 py-2 text-sm font-medium text-[#FCFBF7] hover:bg-[#1D3027]"
      >
        Return home
      </Link>
    </div>
  );
}
