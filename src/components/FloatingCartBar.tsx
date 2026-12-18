import React from 'react';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { formatRupiah } from '../services/storageService';

interface FloatingCartBarProps {
  selectedCount: number;
  totalAmount: number;
  onClear: () => void;
  onCheckout: () => void;
}

export const FloatingCartBar: React.FC<FloatingCartBarProps> = ({
  selectedCount,
  totalAmount,
  onClear,
  onCheckout,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-3 z-40 px-3 sm:bottom-5 sm:px-6 pointer-events-none">
      <div className="pointer-events-auto mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-[#12110e]/95 px-4 py-2.5 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-zinc-400 truncate">
              <span className="font-mono-tabular font-semibold text-zinc-100">
                {selectedCount}
              </span>{' '}
              foto hi-res dipilih
            </p>
            <p className="font-mono-tabular text-sm sm:text-base font-bold text-amber-400">
              {formatRupiah(totalAmount)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClear}
            aria-label="Kosongkan pilihan foto"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Bersihkan</span>
          </button>

          <button
            type="button"
            onClick={onCheckout}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-amber-500 px-4 text-xs sm:text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap"
          >
            <span>Checkout</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
