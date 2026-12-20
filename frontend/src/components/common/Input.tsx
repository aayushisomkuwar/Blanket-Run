import React, { useId } from 'react';
import { classNames } from '../../utils/format';

interface BaseFieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, BaseFieldProps {
  rightSlot?: React.ReactNode;
}

export function Input({
  label,
  error,
  hint,
  required,
  rightSlot,
  className,
  id,
  ...rest
}: InputProps) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className="w-full">
      <label
        htmlFor={fieldId}
        className="mb-1.5 block text-xs font-medium text-[#292D29]"
      >
        {label}
        {required && <span className="ml-0.5 text-[#9B2C2C]" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          className={classNames(
            'min-h-[42px] w-full rounded-sm border bg-[#FCFBF7] px-3 py-2 text-sm text-[#292D29] placeholder:text-[#8A8E88] transition-colors focus:border-[#263D32] focus:outline-none',
            error ? 'border-[#9B2C2C]' : 'border-[#D5D2C9]',
            rightSlot ? 'pr-10' : '',
            className,
          )}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">
            {rightSlot}
          </div>
        )}
      </div>
      {error ? (
        <p id={`${fieldId}-error`} className="mt-1 text-xs text-[#9B2C2C]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className="mt-1 text-xs text-[#5F645E]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement>, BaseFieldProps {
  options: { value: string; label: string }[];
}

export function Select({
  label,
  error,
  hint,
  required,
  options,
  className,
  id,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className="w-full">
      <label
        htmlFor={fieldId}
        className="mb-1.5 block text-xs font-medium text-[#292D29]"
      >
        {label}
        {required && <span className="ml-0.5 text-[#9B2C2C]" aria-hidden="true">*</span>}
      </label>
      <select
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        className={classNames(
          'min-h-[42px] w-full rounded-sm border bg-[#FCFBF7] px-3 py-2 text-sm text-[#292D29] transition-colors focus:border-[#263D32] focus:outline-none',
          error ? 'border-[#9B2C2C]' : 'border-[#D5D2C9]',
          className,
        )}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1 text-xs text-[#9B2C2C]">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-[#5F645E]">{hint}</p>
      ) : null}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement>, BaseFieldProps {}

export function Textarea({
  label,
  error,
  hint,
  required,
  className,
  id,
  rows = 3,
  ...rest
}: TextareaProps) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className="w-full">
      <label
        htmlFor={fieldId}
        className="mb-1.5 block text-xs font-medium text-[#292D29]"
      >
        {label}
        {required && <span className="ml-0.5 text-[#9B2C2C]" aria-hidden="true">*</span>}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        className={classNames(
          'w-full rounded-sm border bg-[#FCFBF7] px-3 py-2 text-sm text-[#292D29] placeholder:text-[#8A8E88] transition-colors focus:border-[#263D32] focus:outline-none',
          error ? 'border-[#9B2C2C]' : 'border-[#D5D2C9]',
          className,
        )}
        {...rest}
      />
      {error ? (
        <p className="mt-1 text-xs text-[#9B2C2C]">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-[#5F645E]">{hint}</p>
      ) : null}
    </div>
  );
}
