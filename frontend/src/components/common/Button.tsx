import React from 'react';
import { Loader2 } from 'lucide-react';
import { classNames } from '../../utils/format';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger' | 'light';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#263D32] text-[#FCFBF7] hover:bg-[#1D3027] border border-transparent disabled:bg-[#263D32]/50',
  secondary:
    'bg-[#FCFBF7] text-[#292D29] border border-[#D5D2C9] hover:border-[#263D32] hover:bg-[#F6F2E9]',
  accent:
    'bg-[#D99A61] text-[#292D29] hover:bg-[#C6864C] border border-transparent font-semibold',
  ghost:
    'bg-transparent text-[#292D29] border border-transparent hover:bg-[#E7E5DF]/70',
  danger:
    'bg-[#9B2C2C] text-[#FCFBF7] hover:bg-[#7F2323] border border-transparent',
  light:
    'bg-[#FCFBF7] text-[#263D32] hover:bg-[#F6F2E9] border border-transparent font-semibold',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-xs gap-1.5',
  md: 'min-h-[40px] px-4 py-2 text-sm gap-2',
  lg: 'min-h-[46px] px-6 py-2.5 text-sm gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classNames(
        'inline-flex items-center justify-center rounded-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
