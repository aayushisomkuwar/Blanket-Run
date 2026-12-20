import React from 'react';
import { classNames } from '../../utils/format';

interface LogoProps {
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * Clean geometric Blanket Run emblem (folded wool weave mark) + Fraunces wordmark.
 */
export function Logo({ tone = 'dark', className }: LogoProps) {
  const strokeColor = tone === 'light' ? '#FCFBF7' : '#263D32';
  const accentColor = '#D99A61';
  const textColor = tone === 'light' ? 'text-[#FCFBF7]' : 'text-[#263D32]';

  return (
    <span className={classNames('inline-flex items-center gap-2.5 whitespace-nowrap shrink-0', className)}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M4 7.5C4 6.11929 5.11929 5 6.5 5H17.5C18.8807 5 20 6.11929 20 7.5V9.5H4V7.5Z"
          stroke={strokeColor}
          strokeWidth="1.75"
        />
        <path
          d="M4 12.25H20"
          stroke={accentColor}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M4 14.5H20V16.5C20 17.8807 18.8807 19 17.5 19H6.5C5.11929 19 4 17.8807 4 16.5V14.5Z"
          stroke={strokeColor}
          strokeWidth="1.75"
        />
      </svg>
      <span
        className={classNames(
          'font-editorial text-xl font-medium tracking-tight',
          textColor,
        )}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Blanket Run
      </span>
    </span>
  );
}
