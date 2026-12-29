import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryItem } from '../types/site';
import { SafeImage } from './SafeImage';

interface GalleryLightboxProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function GalleryLightbox({
  items,
  activeIndex,
  onClose,
  onNavigate,
}: GalleryLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onNavigate((activeIndex - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, items.length, onClose, onNavigate]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const item = items[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full bg-[#111111] border border-neutral-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-800">
          <div className="min-w-0">
            <h3 className="text-base md:text-lg font-semibold text-white truncate">
              {item.title}
            </h3>
            <p className="text-xs text-neutral-400">
              {item.category}
              {item.location ? ` · ${item.location}` : ''}
              {item.year ? ` · ${item.year}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Galeriyi kapat"
            className="w-10 h-10 flex items-center justify-center text-neutral-300 hover:text-black hover:bg-[#FACC15] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative aspect-[16/10] bg-black overflow-hidden">
          <SafeImage
            src={item.imageUrl}
            alt={item.title}
            className="w-full h-full object-cover"
          />
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
                aria-label="Önceki fotoğraf"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/75 border border-neutral-700 text-white hover:bg-[#FACC15] hover:text-black hover:border-[#FACC15] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate((activeIndex + 1) % items.length)}
                aria-label="Sonraki fotoğraf"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/75 border border-neutral-700 text-white hover:bg-[#FACC15] hover:text-black hover:border-[#FACC15] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {item.description && (
          <div className="px-5 py-4 border-t border-neutral-800 flex items-center justify-between gap-4">
            <p className="text-sm text-neutral-300 leading-relaxed">{item.description}</p>
            <span className="font-mono text-xs text-neutral-400 tabular-nums shrink-0">
              {activeIndex + 1} / {items.length}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
