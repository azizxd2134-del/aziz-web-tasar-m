import { useState } from 'react';
import { HardHat } from 'lucide-react';
import { isSafeMediaUrl } from '../utils/validation';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeMediaUrl(src) ? src : '';

  if (!validSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#181818] text-neutral-400 border border-neutral-800/80 ${className}`}
        role="img"
        aria-label={alt}
      >
        <HardHat className="w-8 h-8 text-[#FACC15] mb-2" />
        <span className="text-xs font-medium tracking-wide text-center px-3 text-neutral-300">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
