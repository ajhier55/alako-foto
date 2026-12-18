import React, { useEffect } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { PhotoItem } from '../types/alako';
import { formatRupiah } from '../services/storageService';

interface LightboxModalProps {
  photo: PhotoItem | null;
  photos: PhotoItem[];
  isSelected: boolean;
  onClose: () => void;
  onNavigate: (photo: PhotoItem) => void;
  onToggleSelect: (id: string) => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  photo,
  photos,
  isSelected,
  onClose,
  onNavigate,
  onToggleSelect,
}) => {
  const currentIndex = photo ? photos.findIndex((p) => p.id === photo.id) : -1;

  useEffect(() => {
    if (!photo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && currentIndex >= 0 && currentIndex < photos.length - 1) {
        onNavigate(photos[currentIndex + 1]);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        onNavigate(photos[currentIndex - 1]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [photo, currentIndex, photos, onClose, onNavigate]);

  if (!photo) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < photos.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau Foto ${photo.code}`}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 text-xs sm:text-sm text-zinc-300">
          <span className="font-mono-tabular font-semibold text-amber-400">{photo.code}</span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span className="truncate font-medium text-zinc-100">{photo.title}</span>
          <span aria-hidden="true" className="hidden sm:inline text-zinc-600">·</span>
          <span className="hidden sm:inline truncate text-zinc-400">{photo.sessionName}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pratinjau"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-zinc-200 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Preview Canvas */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8 select-none"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        {hasPrev && (
          <button
            type="button"
            onClick={() => onNavigate(photos[currentIndex - 1])}
            aria-label="Foto sebelumnya"
            className="absolute left-3 sm:left-6 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/70 text-zinc-100 transition-colors hover:border-amber-400/60 hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div className="relative max-h-[72vh] max-w-4xl overflow-hidden rounded-lg border border-white/10 bg-[#0b0b0f] shadow-2xl select-none">
          <img
            src={photo.previewUrl}
            alt={`${photo.title} (${photo.code})`}
            referrerPolicy="no-referrer"
            draggable={false}
            className="protected-photo max-h-[72vh] w-auto object-contain"
          />

          {/* Watermark Diagonal Berulang: Anti-Screenshot & Anti-Crop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            <div className="grid -rotate-24 grid-cols-2 sm:grid-cols-3 gap-x-10 gap-y-10 select-none opacity-90">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="flex flex-col items-center justify-center">
                  <span className="text-xs sm:text-base font-semibold tracking-[0.32em] text-white/35 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] whitespace-nowrap">
                    ALAKO FOTO
                  </span>
                  <span className="font-mono text-[9px] sm:text-[11px] tracking-[0.26em] text-amber-200/30 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] whitespace-nowrap">
                    {photo.code} · PREVIEW
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Layer Transparan Pelindung */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-transparent"
          />
        </div>

        {hasNext && (
          <button
            type="button"
            onClick={() => onNavigate(photos[currentIndex + 1])}
            aria-label="Foto berikutnya"
            className="absolute right-3 sm:right-6 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/70 text-zinc-100 transition-colors hover:border-amber-400/60 hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] bg-[#0a0a0e] px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3 text-xs sm:text-sm text-zinc-400">
          <span>Kategori: {photo.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            Preview {photo.width}×{photo.height}px
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-base font-semibold text-amber-400">
            {formatRupiah(photo.price)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onToggleSelect(photo.id)}
          className={`inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap ${
            isSelected
              ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
              : 'border border-amber-500/50 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
          }`}
        >
          {isSelected ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Terpilih di Keranjang</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Pilih Foto Ini</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
