import React from 'react';
import { Images, LayoutDashboard, ShoppingBag } from 'lucide-react';
import { AppMode } from '../types/alako';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  selectedCount: number;
  pendingOrdersCount: number;
  onOpenCheckout: () => void;
  hidePhotographerTab?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  mode,
  onModeChange,
  selectedCount,
  pendingOrdersCount,
  onOpenCheckout,
  hidePhotographerTab = false,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#070709]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3.5 sm:gap-8 sm:px-6">
        {/* Zone 1: Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => onModeChange('client')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md"
        >
          <img
            src="/logo.png"
            alt="ALAKO FOTO"
            className="h-9 w-9 rounded-md object-contain shrink-0"
          />
          <span className="font-display text-2xl font-semibold tracking-tight text-zinc-50 whitespace-nowrap">
            Alako Foto
          </span>
        </button>

        {/* Zone 2: Mode Switcher (disembunyikan saat klien membuka link/QR) */}
        {!hidePhotographerTab && (
          <nav
            aria-label="Mode Aplikasi"
            className="flex items-center rounded-lg border border-white/[0.08] bg-[#101015] p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => onModeChange('client')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                mode === 'client'
                  ? 'bg-amber-500 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Images className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Galeri Klien</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('photographer')}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                mode === 'photographer'
                  ? 'bg-amber-500 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Dashboard Fotografer</span>
              {pendingOrdersCount > 0 && (
                <span
                  className={`font-mono-tabular text-xs font-semibold ${
                    mode === 'photographer' ? 'text-zinc-950' : 'text-amber-400'
                  }`}
                >
                  ({pendingOrdersCount})
                </span>
              )}
            </button>
          </nav>
        )}

        {/* Zone 3: Single Primary Action / Install */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <PWAInstallButton />
          {mode === 'client' ? (
            <button
              type="button"
              onClick={onOpenCheckout}
              disabled={selectedCount === 0}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                selectedCount > 0
                  ? 'bg-zinc-100 text-zinc-950 hover:bg-amber-400'
                  : 'border border-white/10 bg-white/[0.03] text-zinc-500 cursor-not-allowed'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {selectedCount > 0 ? `Keranjang (${selectedCount})` : 'Keranjang Kosong'}
              </span>
            </button>
          ) : (
            <a
              href="#antrean-pesanan"
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-500/40 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              <span>Antrean Pesanan</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
};
