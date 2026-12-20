import React from 'react';
import { Inbox } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center border border-[#E7E5DF] bg-[#FCFBF7] px-6 py-14 text-center rounded-sm">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-sm bg-[#F6F2E9] text-[#5F645E]">
        {icon || <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="font-editorial text-lg text-[#263D32]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#5F645E]">{description}</p>
      {actionLabel && onAction && (
        <Button className="mt-5" onClick={onAction} size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
