import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  OrderItem,
  OrderStatus,
  PaymentSettings,
  PhotoItem,
} from '../types/alako';
import { formatRupiah } from '../services/storageService';
import {
  BrowserNotificationPermission,
  playOrderNotificationSound,
  triggerSystemNotification,
} from '../services/notificationService';
import { PhotoUploadForm } from './PhotoUploadForm';
import { ShareLink } from './ShareLink';
import { OrderQueue } from './OrderQueue';
import { PaymentSettingsForm } from './PaymentSettingsForm';

const DASHBOARD_PAGE_SIZE = 20;

interface PhotographerDashboardProps {
  photos: PhotoItem[];
  orders: OrderItem[];
  paymentSettings: PaymentSettings;
  notificationPermission: BrowserNotificationPermission;
  onRequestNotificationPermission: () => Promise<void>;
  onPublishPhotos: (photos: PhotoItem[]) => Promise<void>;
  onDeletePhoto: (photoId: string) => void;
  onClearAllPhotos: () => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onSavePaymentSettings: (settings: PaymentSettings) => void;
  onResetDemo: () => void;
}

export const PhotographerDashboard: React.FC<PhotographerDashboardProps> = ({
  photos,
  orders,
  paymentSettings,
  notificationPermission,
  onRequestNotificationPermission,
  onPublishPhotos,
  onDeletePhoto,
  onClearAllPhotos,
  onUpdateOrderStatus,
  onSavePaymentSettings,
  onResetDemo,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const [catalogPage, setCatalogPage] = useState(1);

  const totalCatalogPages = Math.max(
    1,
    Math.ceil(photos.length / DASHBOARD_PAGE_SIZE)
  );

  useEffect(() => {
    if (catalogPage > totalCatalogPages) {
      setCatalogPage(totalCatalogPages);
    }
  }, [catalogPage, totalCatalogPages]);

  const paginatedPhotos = useMemo(() => {
    const start = (catalogPage - 1) * DASHBOARD_PAGE_SIZE;
    return photos.slice(start, start + DASHBOARD_PAGE_SIZE);
  }, [photos, catalogPage]);

  const metrics = useMemo(() => {
    const pendingCount = orders.filter(
      (o) => o.status === 'pending_verification'
    ).length;
    const readyToSendCount = orders.filter(
      (o) => o.status === 'paid_ready_to_send'
    ).length;
    const paidRevenue = orders
      .filter((o) => o.status !== 'pending_verification')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      totalOrders: orders.length,
      pendingCount,
      readyToSendCount,
      paidRevenue,
    };
  }, [orders]);

  const handleTestAlert = async () => {
    playOrderNotificationSound();
    if (notificationPermission === 'default') {
      await onRequestNotificationPermission();
    }
    triggerSystemNotification(
      'Alako Foto — Tes Notifikasi Studio',
      'Suara dan notifikasi pesanan real-time aktif di perangkat ini.'
    );
  };

  const handleConfirmClearAll = async () => {
    setIsClearingAll(true);
    setClearError(null);
    try {
      await onClearAllPhotos();
      setConfirmClearAll(false);
      setCatalogPage(1);
    } catch (err) {
      setClearError(
        err instanceof Error
          ? err.message
          : 'Gagal membersihkan seluruh foto. Silakan coba lagi.'
      );
    } finally {
      setIsClearingAll(false);
    }
  };

  const catalogStart =
    photos.length === 0 ? 0 : (catalogPage - 1) * DASHBOARD_PAGE_SIZE + 1;
  const catalogEnd = Math.min(catalogPage * DASHBOARD_PAGE_SIZE, photos.length);

  return (
    <main className="mx-auto max-w-[1320px] space-y-8 px-4 pb-10 pt-8 sm:px-6 sm:pt-10">
      {/* Top Studio Control Header */}
      <section className="flex flex-col gap-5 border-b border-white/[0.08] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-widest text-amber-400">
            Dashboard Fotografer · Manajemen Galeri &amp; Pesanan
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl text-balance">
            Pantau pesanan masuk &amp; unggah preview klien.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {notificationPermission !== 'granted' ? (
            <button
              type="button"
              onClick={() => void onRequestNotificationPermission()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {notificationPermission === 'denied'
                  ? 'Izin Notifikasi Diblokir Browser'
                  : 'Aktifkan Notifikasi HP / Laptop'}
              </span>
            </button>
          ) : (
            <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-medium text-emerald-300 whitespace-nowrap">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Notifikasi Sistem Aktif</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => void handleTestAlert()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#121218] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-500/40 hover:text-amber-300 whitespace-nowrap"
          >
            <Volume2 className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Tes Suara &amp; Notifikasi</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#121218] px-3.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Data Demo</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1">
              <span className="text-xs text-rose-200">Reset?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmReset(false);
                  setCatalogPage(1);
                }}
                className="rounded px-2 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                Ya
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded px-2 py-1 text-xs text-zinc-300 hover:bg-white/10"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </section>

      {notificationPermission === 'denied' && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <BellOff className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            Izin notifikasi sistem diblokir oleh browser Anda. Aktifkan izin notifikasi di ikon gembok/pengaturan bilah alamat agar notifikasi pesanan baru muncul di OS HP maupun laptop.
          </span>
        </div>
      )}

      {/* 4-Column KPI Row */}
      <section
        aria-label="Ringkasan Performa Studio"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-white/[0.08] bg-[#0e0e13] p-4 sm:p-5">
          <p className="text-xs text-zinc-400">Menunggu Verifikasi</p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-amber-400">
            {metrics.pendingCount}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0e0e13] p-4 sm:p-5">
          <p className="text-xs text-zinc-400">Perlu Kirim Hi-Res</p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-sky-300">
            {metrics.readyToSendCount}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0e0e13] p-4 sm:p-5">
          <p className="text-xs text-zinc-400">Total Pesanan</p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-zinc-100">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0e0e13] p-4 sm:p-5">
          <p className="text-xs text-zinc-400">Pendapatan Terverifikasi</p>
          <p className="mt-2 font-mono-tabular text-xl sm:text-2xl font-bold text-emerald-400">
            {formatRupiah(metrics.paidRevenue)}
          </p>
        </div>
      </section>

      {/* Order Queue */}
      <OrderQueue orders={orders} onUpdateStatus={onUpdateOrderStatus} />

      {/* Upload & Compression Form */}
      <PhotoUploadForm
        existingPhotos={photos}
        onPublishPhotos={async (newItems) => {
          await onPublishPhotos(newItems);
          setCatalogPage(1);
        }}
      />

      {/* Share Link for Clients */}
      <ShareLink
        sessionName={photos.length > 0 ? photos[0].sessionName : 'Semua Sesi'}
        baseUrl="https://alako-foto.vercel.app"
      />

      {/* Payment Accounts & QRIS Settings */}
      <PaymentSettingsForm
        settings={paymentSettings}
        onSaveSettings={onSavePaymentSettings}
      />

      {/* Active Gallery Catalog Manager */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#0e0e13] p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-zinc-50">
              Katalog Preview Aktif ({photos.length})
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Kelola daftar foto yang saat ini tampil di Galeri Klien (maksimal {DASHBOARD_PAGE_SIZE} foto per halaman).
            </p>
          </div>

          {photos.length > 0 && (
            <div className="shrink-0">
              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => {
                    setClearError(null);
                    setConfirmClearAll(true);
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 text-xs font-medium text-rose-300 transition-colors hover:border-rose-500/50 hover:bg-rose-500/20 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Bersihkan Semua Foto</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-1.5">
                  <span className="text-xs font-medium text-rose-200">
                    Hapus {photos.length} foto?
                  </span>
                  <button
                    type="button"
                    disabled={isClearingAll}
                    onClick={() => void handleConfirmClearAll()}
                    className="inline-flex items-center gap-1 rounded bg-rose-500/30 px-2.5 py-1 text-xs font-semibold text-rose-100 hover:bg-rose-500/40 disabled:opacity-50"
                  >
                    {isClearingAll && (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    )}
                    <span>{isClearingAll ? 'Menghapus...' : 'Ya, Hapus'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isClearingAll}
                    onClick={() => setConfirmClearAll(false)}
                    className="rounded px-2 py-1 text-xs text-zinc-300 hover:bg-white/10 disabled:opacity-50"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {clearError && (
          <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {clearError}
          </div>
        )}

        {photos.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-zinc-500">
            Belum ada foto di katalog aktif. Unggah foto baru di atas untuk mulai menampilkan ke klien.
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#14141b] p-2.5"
                >
                  <img
                    src={photo.previewUrl}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 shrink-0 rounded-lg object-cover border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tabular text-xs font-semibold text-amber-400">
                        {photo.code}
                      </span>
                      <span aria-hidden="true" className="text-zinc-600">·</span>
                      <span className="truncate text-xs font-medium text-zinc-100">
                        {photo.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                      {photo.sessionName} ·{' '}
                      <span className="font-mono-tabular text-zinc-200">
                        {formatRupiah(photo.price)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePhoto(photo.id)}
                    aria-label={`Hapus ${photo.code} dari katalog`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/5 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {totalCatalogPages > 1 && (
              <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-4 sm:flex-row">
                <p className="text-xs text-zinc-400 tabular-nums">
                  Halaman <span className="font-semibold text-zinc-100">{catalogPage}</span> dari{' '}
                  <span className="font-semibold text-zinc-100">{totalCatalogPages}</span> · Menampilkan{' '}
                  <span className="text-zinc-200">{catalogStart}–{catalogEnd}</span> dari{' '}
                  <span className="text-zinc-200">{photos.length}</span> foto
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={catalogPage <= 1}
                    onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#14141b] px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Sebelumnya</span>
                  </button>

                  {Array.from({ length: totalCatalogPages }, (_, i) => i + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCatalogPage(pageNum)}
                        className={`h-8 min-w-[32px] rounded-lg px-2 text-xs font-semibold tabular-nums transition-colors ${
                          pageNum === catalogPage
                            ? 'bg-amber-500 text-zinc-950'
                            : 'border border-white/10 bg-[#14141b] text-zinc-300 hover:border-amber-400/50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={catalogPage >= totalCatalogPages}
                    onClick={() =>
                      setCatalogPage((p) => Math.min(totalCatalogPages, p + 1))
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#14141b] px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
};