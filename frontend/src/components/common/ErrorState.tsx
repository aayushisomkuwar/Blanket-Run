import React from 'react';
import { AlertCircle, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  statusCode?: number;
  onRetry?: () => void;
}

export function ErrorState({
  title,
  message,
  statusCode,
  onRetry,
}: ErrorStateProps) {
  const isOffline = statusCode === 0;
  const isForbidden = statusCode === 403;

  const Icon = isOffline ? WifiOff : isForbidden ? ShieldAlert : AlertCircle;
  const defaultTitle = isOffline
    ? 'No internet connection'
    : isForbidden
      ? 'Permission denied'
      : statusCode === 401
        ? 'Session expired'
        : 'Unable to load data';

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center border border-[#E7E5DF] bg-[#FCFBF7] px-6 py-12 text-center rounded-sm"
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-sm bg-[#F6F2E9] text-[#9B2C2C]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-editorial text-lg text-[#292D29]">{title || defaultTitle}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#5F645E]">{message}</p>
      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          className="mt-5"
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={onRetry}
        >
          Retry
        </Button>
      )}
    </div>
  );
}
