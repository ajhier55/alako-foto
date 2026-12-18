import React, { useState } from 'react';
import { Camera, Check, Expand } from 'lucide-react';
import { PhotoItem } from '../types/alako';
import { formatRupiah } from '../services/storageService';

interface PhotoCardProps {
  photo: PhotoItem;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onOpenPreview: (photo: PhotoItem) => void;
}

export const PhotoCard: React.FC<PhotoCardProps> = ({
  photo,
  isSelected,
  onToggleSelect,
  onOpenPreview,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      className={`group break-inside-avoid overflow-hidden rounded-xl border transition-colors duration-200 ${
        isSelected
          ? 'border-amber-500/70 bg-[#14120e]'
          : 'border-white/[0.08] bg-[#0e0e13] hover:border-white/20'
      }`}
    >
      {/* Interactive Preview Surface */}
      <div
        className="relative overflow-hidden bg-[#16161d] cursor-zoom-in select-none"
        onClick={() => onOpenPreview(photo)}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        role="button"
        tabIndex={0}
        aria-label={`Lihat pratinjau ${photo.code} ${photo.title}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenPreview(photo);
          }
        }}
      >
        {!imgError ? (
          <img
            src={photo.previewUrl}
            alt={`${photo.title} — ${photo.sessionName} (${photo.code})`}
            referrerPolicy="no-referrer"
            draggable={false}
            loading="lazy"
            onError={() => setImgError(true)}
            className="protected-photo w-full h-auto block object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-900 via-zinc-950 to-amber-950/30 p-6 text-center">
            <Camera className="h-8 w-8 text-amber-500/50" aria-hidden="true" />
            <span className="font-mono-tabular text-xs text-zinc-400">{photo.code}</span>
            <span className="text-xs text-zinc-500">{photo.title}</span>
          </div>
        )}

        {/* Watermark Diagonal Berulang: Anti-Screenshot & Anti-Crop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <div className="grid -rotate-24 grid-cols-2 gap-x-8 gap-y-7 select-none opacity-90">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex flex-col items-center justify-center">
                <span className="text-[11px] sm:text-xs font-semibold tracking-[0.28em] text-white/35 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] whitespace-nowrap">
                  ALAKO FOTO
                </span>
                <span className="text-[9px] font-mono tracking-[0.24em] text-amber-200/30 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] whitespace-nowrap">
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

        {/* Bottom Scrim & Expand Affordance on Hover */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/25 to-transparent opacity-80 transition-opacity group-hover:opacity-100" />

        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-zinc-200">
          <span className="font-mono-tabular font-medium tracking-wide text-zinc-100 drop-shadow">
            {photo.code}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-200/90 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <Expand className="h-3 w-3" aria-hidden="true" />
            <span>Perbesar</span>
          </span>
        </div>
      </div>

      {/* Card Footer: Metadata + Price + Multi-Select Action */}
      <div className="flex items-center justify-between gap-3 p-3.5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium text-zinc-100">
            {photo.title}
          </h3>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
            <span className="truncate">{photo.sessionName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-amber-400 shrink-0">
              {formatRupiah(photo.price)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleSelect(photo.id)}
          aria-pressed={isSelected}
          className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap ${
            isSelected
              ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
              : 'border border-white/15 bg-white/[0.04] text-zinc-200 hover:border-amber-500/50 hover:text-amber-300'
          }`}
        >
          {isSelected ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dipilih</span>
            </>
          ) : (
            <span>Pilih</span>
          )}
        </button>
      </div>
    </article>
  );
};
