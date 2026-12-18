import React, { useMemo, useState } from 'react';
import { CheckSquare, Search, Square, Loader2, Scan } from 'lucide-react';
import { PhotoItem } from '../types/alako';
import { PhotoCard } from './PhotoCard';
import { FaceScan } from './FaceScan';
import { storageService } from '../services/storageService';

interface ClientGalleryProps {
  photos: PhotoItem[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onSelectMany: (ids: string[]) => void;
  onClearSelection: () => void;
  onOpenPreview: (photo: PhotoItem) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoading?: boolean;
}

export const ClientGallery: React.FC<ClientGalleryProps> = ({
  photos,
  selectedIds,
  onToggleSelect,
  onSelectMany,
  onClearSelection,
  onOpenPreview,
  onLoadMore,
  hasMore,
  isLoading,
}) => {
  const [activeSession, setActiveSession] = useState<string>(() => {
    const stored = localStorage.getItem('alako_active_session');
    return stored || 'Semua Sesi';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFaceScan, setShowFaceScan] = useState(false);

  const sessions = useMemo(() => {
    const unique = Array.from(new Set(photos.map((p) => p.sessionName)));
    return ['Semua Sesi', ...unique];
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((photo) => {
      const matchesSession =
        activeSession === 'Semua Sesi' || photo.sessionName === activeSession;
      const matchesSearch =
        !q ||
        photo.code.toLowerCase().includes(q) ||
        photo.title.toLowerCase().includes(q) ||
        photo.sessionName.toLowerCase().includes(q) ||
        photo.category.toLowerCase().includes(q);
      return matchesSession && matchesSearch;
    });
  }, [photos, activeSession, searchQuery]);

  const allFilteredSelected =
    filteredPhotos.length > 0 &&
    filteredPhotos.every((p) => selectedIds.includes(p.id));

  const handleToggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredPhotos.map((p) => p.id));
      onSelectMany(selectedIds.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = Array.from(
        new Set([...selectedIds, ...filteredPhotos.map((p) => p.id)])
      );
      onSelectMany(merged);
    }
  };

  return (
    <main className="mx-auto max-w-[1320px] px-4 pb-28 pt-8 sm:px-6 sm:pt-12">
      {/* Editorial Hero Intro */}
      <section className="border-b border-white/[0.08] pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest text-amber-400">
              Galeri Preview Klien · Resolusi Ringan Berwatermark
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-zinc-50 sm:text-5xl text-balance">
              Pilih momen terbaik Anda untuk cetak &amp; arsip hi-res.
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-zinc-400">
              Klik foto untuk pratinjau penuh atau centang beberapa foto sekaligus, lalu selesaikan pembayaran E-Wallet untuk menerima tautan file original bebas watermark.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t border-white/[0.08] pt-4 lg:border-t-0 lg:pt-0 shrink-0">
            <div>
              <p className="text-xs text-zinc-500">Total Foto</p>
              <p className="mt-1 font-mono-tabular text-xl font-semibold text-zinc-100">
                {photos.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Sesi Aktif</p>
              <p className="mt-1 font-mono-tabular text-xl font-semibold text-zinc-100">
                {sessions.length - 1}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Dipilih</p>
              <p className="mt-1 font-mono-tabular text-xl font-semibold text-amber-400">
                {selectedIds.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* Session Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter sesi pemotretan"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {sessions.map((session) => {
            const active = session === activeSession;
            return (
              <button
                key={session}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSession(session)}
                className={`h-9 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  active
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'border border-white/[0.08] bg-[#101015] text-zinc-300 hover:border-white/20 hover:text-zinc-100'
                }`}
              >
                {session}
              </button>
            );
          })}
        </div>

        {/* Search + Bulk Select */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex-1 sm:w-60">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode (ALK-001)..."
              aria-label="Cari kode foto atau nama sesi"
              className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#101015] pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          {filteredPhotos.length > 0 && (
            <button
              type="button"
              onClick={handleToggleSelectAllFiltered}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101015] px-3 text-xs font-medium text-zinc-300 transition-colors hover:border-amber-500/40 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              {allFilteredSelected ? (
                <>
                  <CheckSquare className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Batal Semua</span>
                </>
              ) : (
                <>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pilih Semua</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowFaceScan(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20 whitespace-nowrap shrink-0"
          >
            <Scan className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan Wajah</span>
          </button>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="hidden sm:inline-flex h-10 items-center rounded-lg px-2.5 text-xs text-zinc-400 hover:text-zinc-100 whitespace-nowrap shrink-0"
            >
              Reset ({selectedIds.length})
            </button>
          )}
        </div>
      </section>

      {/* Responsive Masonry Gallery */}
      {filteredPhotos.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-white/[0.08] bg-[#0e0e13] p-12 text-center">
          <p className="font-display text-2xl font-medium text-zinc-200">
            Foto tidak ditemukan
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Coba ubah filter sesi atau kata kunci pencarian kode foto Anda.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveSession('Semua Sesi');
              setSearchQuery('');
            }}
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-amber-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
          >
            Tampilkan Semua Foto
          </button>
        </div>
      ) : (
        <section
          aria-label="Grid Galeri Foto Preview"
          className="mt-7 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3"
        >
          {filteredPhotos.map((photo) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              isSelected={selectedIds.includes(photo.id)}
              onToggleSelect={onToggleSelect}
              onOpenPreview={onOpenPreview}
            />
          ))}
        </section>
      )}

      {hasMore && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#101015] px-6 text-xs font-medium text-zinc-300 transition-colors hover:border-amber-500/40 hover:text-amber-300 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Memuat...</span>
              </>
            ) : (
              <span>Muat Lebih Banyak Foto</span>
            )}
          </button>
        </div>
      )}
      {showFaceScan && (
        <FaceScan
          onScan={(descriptor) => {
            // Store descriptor for matching
            localStorage.setItem('alako_face_descriptor', JSON.stringify(Array.from(descriptor)));
            setShowFaceScan(false);
          }}
          onClose={() => setShowFaceScan(false)}
        />
      )}
    </main>
  );
};
