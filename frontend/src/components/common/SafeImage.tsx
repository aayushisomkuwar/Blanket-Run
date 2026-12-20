import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { classNames } from '../../utils/format';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

/**
 * Resilient image component that ensures zero broken frames via styled fallback.
 */
export function SafeImage({
  src,
  alt,
  fallbackTitle,
  className,
  ...rest
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle || 'Editorial visual'}
        className={classNames(
          'flex flex-col items-center justify-center bg-gradient-to-br from-[#263D32] to-[#314E40] p-6 text-center text-[#FCFBF7]',
          className,
        )}
      >
        <Layers className="mb-2 h-8 w-8 text-[#D99A61]/90" aria-hidden="true" />
        <span className="font-editorial text-sm">{fallbackTitle || alt || 'Blanket Run'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      {...rest}
    />
  );
}
