import React from 'react';
import { BellRing, ArrowRight, X } from 'lucide-react';
import { OrderItem } from '../types/alako';
import { formatRupiah } from '../services/storageService';

interface RealtimeOrderBannerProps {
  order: OrderItem | null;
  onDismiss: () => void;
  onInspectOrder: () => void;
}

export const RealtimeOrderBanner: React.FC<RealtimeOrderBannerProps> = ({
  order,
  onDismiss,
  onInspectOrder,
}) => {
  if (!order) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="border-b border-amber-400/50 bg-amber-500 text-zinc-950 shadow-lg"
    >
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-950/15 text-zinc-950">
            <BellRing className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold tracking-tight">
              Pesanan Baru Masuk · {order.orderCode} ({order.paymentMethod})
            </p>
            <p className="text-xs font-medium text-zinc-900 truncate">
              {order.clientName} memesan {order.photoCodes.join(', ')} ·{' '}
              <span className="font-mono-tabular font-bold">
                {formatRupiah(order.totalAmount)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onInspectOrder}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-zinc-900 whitespace-nowrap"
          >
            <span>Verifikasi Sekarang</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup peringatan pesanan"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950/10 text-zinc-950 hover:bg-zinc-950/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
