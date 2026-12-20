import React from 'react';
import { Cloud, FlaskConical } from 'lucide-react';
import { appConfig } from '../../config/env';
import { classNames } from '../../utils/format';

interface EnvironmentBadgeProps {
  compact?: boolean;
  className?: string;
}

/**
 * Clearly communicates whether the workspace is running against local Demo Mode
 * data or connected to the real AWS API Gateway backend.
 */
export function EnvironmentBadge({ compact = false, className }: EnvironmentBadgeProps) {
  const isConnectedToAws = !appConfig.isMockData && Boolean(appConfig.apiBaseUrl);

  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0',
        isConnectedToAws
          ? 'border-[#263D32]/30 bg-[#DCE4DC]/55 text-[#263D32]'
          : 'border-[#D99A61]/50 bg-[#F6F2E9] text-[#8F531B]',
        className,
      )}
      title={
        isConnectedToAws
          ? `Connected to AWS API Gateway (${appConfig.apiBaseUrl})`
          : 'Running locally with sample demonstration data (changes are not saved to AWS)'
      }
    >
      {isConnectedToAws ? (
        <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{isConnectedToAws ? (compact ? 'AWS' : 'Connected to AWS') : 'Demo Mode'}</span>
    </span>
  );
}
