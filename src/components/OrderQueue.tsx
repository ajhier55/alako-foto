import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  CheckCircle2,
  Clock,
  MessageCircle,
} from 'lucide-react';
import { OrderItem, OrderStatus } from '../types/alako';
import {
  buildWhatsAppDeliveryUrl,
  formatRupiah,
} from '../services/storageService';

interface OrderQueueProps {
  orders: OrderItem[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
}

const STATUS_META: Record<
  OrderStatus,
  { label: string; className: string; icon: React.ReactNode }
> = {
  pending_verification: {
    label: 'Menunggu Verifikasi',
    className: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    icon: <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  paid_ready_to_send: {
    label: 'Lunas - Perlu Kirim Hi-Res',
    className: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  delivered: {
    label: 'Terkirim',
    className: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    icon: <CheckCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export const OrderQueue: React.FC<OrderQueueProps> = ({
  orders,
  onUpdateStatus,
}) => {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');

  const filteredOrders = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const counts = useMemo(() => {
    return {
      all: orders.length,
      pending_verification: orders.filter((o) => o.status === 'pending_verification')
        .length,
      paid_ready_to_send: orders.filter((o) => o.status === 'paid_ready_to_send')
        .length,
      delivered: orders.filter((o) => o.status === 'delivered').length,
    };
  }, [orders]);

  return (
    <section
      id="antrean-pesanan"
      className="rounded-2xl border border-white/[0.08] bg-[#0e0e13] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-zinc-50">
            Antrean Pesanan Masuk
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Verifikasi transfer E-Wallet klien, kirim tautan hi-res via WhatsApp, lalu tandai selesai.
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Semua (${counts.all})` },
              {
                id: 'pending_verification',
                label: `Menunggu Verifikasi (${counts.pending_verification})`,
              },
              {
                id: 'paid_ready_to_send',
                label: `Perlu Kirim (${counts.paid_ready_to_send})`,
              },
              { id: 'delivered', label: `Terkirim (${counts.delivered})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'border border-white/10 bg-[#14141b] text-zinc-300 hover:border-white/20'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-zinc-300">
            Belum ada pesanan pada kategori ini.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Pesanan baru dari Galeri Klien akan langsung muncul secara otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-white/[0.06]">
          {filteredOrders.map((order) => {
            const statusInfo = STATUS_META[order.status];
            const waUrl = buildWhatsAppDeliveryUrl(order);
            const dateStr = new Date(order.createdAt).toLocaleString('id-ID', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={order.id}
                className="flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-tabular text-sm font-semibold text-amber-400">
                      {order.orderCode}
                    </span>
                    <span className="text-sm font-semibold text-zinc-100">
                      {order.clientName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium ${statusInfo.className}`}
                    >
                      {statusInfo.icon}
                      <span>{statusInfo.label}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                    <span className="font-mono-tabular text-zinc-300">
                      {order.whatsapp}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{order.email}</span>
                    <span aria-hidden="true">·</span>
                    <span>Metode: {order.paymentMethod}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{dateStr}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-zinc-500">Foto dibeli:</span>
                    <span className="font-mono-tabular font-medium text-zinc-200">
                      {order.photoCodes.join(', ')}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className="font-mono-tabular font-semibold text-amber-300">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {order.status === 'pending_verification' && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStatus(order.id, 'paid_ready_to_send')
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tandai Lunas</span>
                    </button>
                  )}

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kirim via WhatsApp</span>
                  </a>

                  {order.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'delivered')}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:text-emerald-300 whitespace-nowrap"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Selesai Terkirim</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
