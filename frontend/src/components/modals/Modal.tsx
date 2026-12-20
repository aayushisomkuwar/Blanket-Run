import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { classNames } from '../../utils/format';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-[#292D29]/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={classNames(
          'relative z-10 max-h-[90vh] w-full overflow-y-auto border border-[#E7E5DF] bg-[#FCFBF7] rounded-sm shadow-md',
          SIZE_MAP[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E7E5DF] px-6 py-4">
          <div>
            <h2 id="modal-title" className="font-editorial text-xl text-[#263D32]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[#5F645E]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm p-1.5 text-[#5F645E] transition-colors hover:bg-[#F6F2E9] hover:text-[#292D29]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
