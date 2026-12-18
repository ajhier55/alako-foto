/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  AppMode,
  EWalletMethod,
  OrderItem,
  OrderStatus,
  PaymentSettings,
  PhotoItem,
} from './types/alako';
import { formatRupiah, storageService } from './services/storageService';
import {
  BrowserNotificationPermission,
  getBrowserNotificationPermission,
  playOrderNotificationSound,
  requestBrowserNotificationPermission,
  triggerSystemNotification,
} from './services/notificationService';
import { Header } from './components/Header';
import { ClientGallery } from './components/ClientGallery';
import { LightboxModal } from './components/LightboxModal';
import { FloatingCartBar } from './components/FloatingCartBar';
import { CheckoutModal } from './components/CheckoutModal';
import { PhotographerDashboard } from './components/PhotographerDashboard';
import { RealtimeOrderBanner } from './components/RealtimeOrderBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';

const ADMIN_PIN = (import.meta.env.VITE_ADMIN_PIN as string | undefined) || '2026';
const ADMIN_AUTH_KEY = 'alako_admin_unlocked_v1';
const PAGE_SIZE = 20;

function dedupePhotos(list: PhotoItem[]): PhotoItem[] {
  const seen = new Set<string>();
  const result: PhotoItem[] = [];
  for (const item of list) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export default function App() {
  // Deteksi sejak awal apakah dibuka melalui link/QR klien (?mode=client)
  const [isClientLocked] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'client';
  });

  const [mode, setMode] = useState<AppMode>('client');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ADMIN_AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [totalPhotosCount, setTotalPhotosCount] = useState(0);
  const [hasMorePhotos, setHasMorePhotos] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [orders, setOrders] = useState<OrderItem[]>(() =>
    storageService.getOrders()
  );
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(() =>
    storageService.getPaymentSettings()
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewPhoto, setPreviewPhoto] = useState<PhotoItem | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [alertOrder, setAlertOrder] = useState<OrderItem | null>(null);
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() =>
      getBrowserNotificationPermission()
    );

  // Objek biasa (bukan Map) agar pilihan lintas-halaman tetap aman tanpa risiko .set() undefined
  const photoCatalogRef = useRef<Record<string, PhotoItem>>({});
  const currentPageRef = useRef<number>(1);
  currentPageRef.current = currentPage;

  const registerPhotosInCatalog = useCallback((items: PhotoItem[]) => {
    if (!photoCatalogRef.current) {
      photoCatalogRef.current = {};
    }
    for (const item of items) {
      if (item?.id) {
        photoCatalogRef.current[item.id] = item;
      }
    }
  }, []);

  const loadPhotosPage = useCallback(
    async (page: number, options?: { silent?: boolean; scrollTop?: boolean }) => {
      const targetPage = Math.max(1, page);
      if (!options?.silent) {
        setIsLoadingPage(true);
      }
      try {
        const res = await storageService.getPhotosPageFromServer(targetPage, PAGE_SIZE);
        const cleanPhotos = dedupePhotos(res.photos);
        registerPhotosInCatalog(cleanPhotos);
        setPhotos(cleanPhotos);
        setTotalPhotosCount(res.total);
        const totalPages = Math.max(1, Math.ceil(res.total / PAGE_SIZE));
        setHasMorePhotos(targetPage < totalPages);
        setCurrentPage(targetPage);
      } catch {
        const localRes = storageService.getPhotosPage(targetPage, PAGE_SIZE);
        const cleanPhotos = dedupePhotos(localRes.photos);
        registerPhotosInCatalog(cleanPhotos);
        setPhotos(cleanPhotos);
        setTotalPhotosCount(localRes.total);
        setHasMorePhotos(localRes.hasMore);
        setCurrentPage(targetPage);
      } finally {
        if (!options?.silent) {
          setIsLoadingPage(false);
        }
        setIsInitialLoading(false);
        if (options?.scrollTop) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    },
    [registerPhotosInCatalog]
  );

  // Kunci mode klien dan terapkan filter sesi dari URL params (QR code / link)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlMode = params.get('mode');
    const urlSession = params.get('session');
    if (urlMode === 'client') {
      setMode('client');
      if (urlSession) {
        localStorage.setItem('alako_active_session', urlSession);
      }
    }
  }, []);

  // Proteksi anti-simpan & anti-screenshot untuk mode klien
  useEffect(() => {
    if (mode !== 'client' && !isClientLocked) return;

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    const handleDragStart = (e: DragEvent) => e.preventDefault();
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.key === 'PrintScreen' ||
        ((e.ctrlKey || e.metaKey) && ['s', 'p', 'u'].includes(key)) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['s', 'i', 'c', 'j'].includes(key))
      ) {
        e.preventDefault();
        if (navigator.clipboard && e.key === 'PrintScreen') {
          void navigator.clipboard.writeText('');
        }
      }
    };

    const handleBlur = () => document.body.classList.add('privacy-blur');
    const handleFocus = () => document.body.classList.remove('privacy-blur');

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.body.classList.remove('privacy-blur');
    };
  }, [mode, isClientLocked]);

  // Fungsi aman untuk pindah mode (diblokir jika dibuka dari link klien)
  const handleSafeModeChange = (nextMode: AppMode) => {
    if (isClientLocked && nextMode === 'photographer') {
      return;
    }
    setMode(nextMode);
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setIsAdminUnlocked(true);
      setPinError('');
      setPinInput('');
      try {
        localStorage.setItem(ADMIN_AUTH_KEY, 'true');
      } catch {
        // Abaikan jika localStorage penuh
      }
    } else {
      setPinError('PIN admin salah. Silakan coba lagi.');
    }
  };

  const handleAdminLogout = () => {
    setIsAdminUnlocked(false);
    setMode('client');
    try {
      localStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Abaikan
    }
  };

  // Load initial photos (halaman 1, 20 foto)
  useEffect(() => {
    void loadPhotosPage(1);
  }, [loadPhotosPage]);

  // Subscribe to real-time updates (hindari reset pilihan klien saat sync)
  useEffect(() => {
    void storageService.syncFromCloud().then(async (synced) => {
      if (synced.photos) {
        registerPhotosInCatalog(synced.photos);
        await loadPhotosPage(currentPageRef.current, { silent: true });
      }
      if (synced.orders) setOrders(synced.orders);
      if (synced.paymentSettings) setPaymentSettings(synced.paymentSettings);
    });

    const unsubscribe = storageService.subscribe((event) => {
      if (event.type === 'PHOTOS_UPDATED') {
        void loadPhotosPage(currentPageRef.current, { silent: true });
      } else if (event.type === 'SETTINGS_UPDATED') {
        setPaymentSettings(storageService.getPaymentSettings());
      } else if (event.type === 'ORDER_UPDATED') {
        setOrders(storageService.getOrders());
      } else if (event.type === 'NEW_ORDER') {
        setOrders(storageService.getOrders());
        if (event.order && !isClientLocked) {
          setAlertOrder(event.order);
          playOrderNotificationSound();
          triggerSystemNotification(
            `Pesanan Baru ${event.order.orderCode} — Alako Foto`,
            `${event.order.clientName} (${event.order.paymentMethod}) · ${event.order.photoCodes.join(', ')} · ${formatRupiah(event.order.totalAmount)}`
          );
        }
      }
    });
    return unsubscribe;
  }, [isClientLocked, loadPhotosPage, registerPhotosInCatalog]);

  const handleSelectMany = useCallback((ids: string[]) => {
    setSelectedIds(Array.from(new Set(ids)));
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const uniquePrev = Array.from(new Set(prev));
      return uniquePrev.includes(id)
        ? uniquePrev.filter((item) => item !== id)
        : [...uniquePrev, id];
    });
  }, []);

  const selectedPhotos = useMemo(() => {
    const uniqueIds = Array.from(new Set(selectedIds));
    const currentMap: Record<string, PhotoItem> = {};
    for (const p of photos) {
      currentMap[p.id] = p;
    }
    const result: PhotoItem[] = [];
    for (const id of uniqueIds) {
      const photo = currentMap[id] ?? photoCatalogRef.current?.[id];
      if (photo) result.push(photo);
    }
    return result;
  }, [photos, selectedIds]);

  const totalAmount = useMemo(
    () => selectedPhotos.reduce((sum, p) => sum + p.price, 0),
    [selectedPhotos]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'pending_verification').length,
    [orders]
  );

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalPhotosCount / PAGE_SIZE)),
    [totalPhotosCount]
  );

  const handlePageChange = useCallback(
    (page: number) => {
      void loadPhotosPage(page, { scrollTop: true });
    },
    [loadPhotosPage]
  );

  const handleRequestPermission = async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotificationPermission(perm);
  };

  const handleConfirmPayment = (payload: {
    clientName: string;
    whatsapp: string;
    email: string;
    paymentMethod: EWalletMethod;
  }): OrderItem => {
    if (!isClientLocked && getBrowserNotificationPermission() === 'default') {
      void requestBrowserNotificationPermission().then(setNotificationPermission);
    }

    const order = storageService.createOrder({
      clientName: payload.clientName,
      whatsapp: payload.whatsapp,
      email: payload.email,
      paymentMethod: payload.paymentMethod,
      photoIds: selectedPhotos.map((p) => p.id),
      photoCodes: selectedPhotos.map((p) => p.code),
      totalAmount,
    });

    setOrders(storageService.getOrders());
    setSelectedIds([]);
    return order;
  };

  const handlePublishPhotos = async (newPhotos: PhotoItem[]): Promise<void> => {
    if (!Array.isArray(newPhotos) || newPhotos.length === 0) return;
    const safeBatch = newPhotos.map((item) => ({ ...item }));
    registerPhotosInCatalog(safeBatch);
    await storageService.addPhotos(safeBatch);
    await loadPhotosPage(1, { silent: true });
  };

  const handleDeletePhoto = (photoId: string) => {
    if (photoCatalogRef.current) {
      delete photoCatalogRef.current[photoId];
    }
    storageService.deletePhoto(photoId);
    setSelectedIds((prev) => prev.filter((id) => id !== photoId));
    void loadPhotosPage(currentPageRef.current, { silent: true });
  };

  const handleClearAllPhotos = async (): Promise<void> => {
    photoCatalogRef.current = {};
    await storageService.clearAllPhotos();
    setPhotos([]);
    setTotalPhotosCount(0);
    setSelectedIds([]);
    setHasMorePhotos(false);
    setCurrentPage(1);
    setPreviewPhoto(null);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    const updated = storageService.updateOrderStatus(orderId, status);
    setOrders(updated);
    if (alertOrder?.id === orderId) {
      setAlertOrder(null);
    }
  };

  const handleSavePaymentSettings = (next: PaymentSettings) => {
    const saved = storageService.savePaymentSettings(next);
    setPaymentSettings(saved);
  };

  const handleResetDemo = () => {
    photoCatalogRef.current = {};
    const reset = storageService.resetDemoData();
    setPhotos(reset.photos);
    setTotalPhotosCount(0);
    setOrders(reset.orders);
    setPaymentSettings(reset.paymentSettings);
    setSelectedIds([]);
    setCurrentPage(1);
    setAlertOrder(null);
  };

  const paginationItems = useMemo((): (number | 'ellipsis')[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis')[] = [1];
    if (currentPage > 3) pages.push('ellipsis');
    for (
      let p = Math.max(2, currentPage - 1);
      p <= Math.min(totalPages - 1, currentPage + 1);
      p++
    ) {
      pages.push(p);
    }
    if (currentPage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [currentPage, totalPages]);

  const renderPaginationBar = () => {
    if (totalPhotosCount <= PAGE_SIZE && totalPages <= 1) return null;
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, totalPhotosCount);

    return (
      <div className="mx-auto max-w-[1320px] px-4 pb-8 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0e0e13] px-4 py-3 sm:flex-row">
          <p className="text-xs text-zinc-400 tabular-nums">
            Halaman <span className="font-semibold text-zinc-100">{currentPage}</span> dari{' '}
            <span className="font-semibold text-zinc-100">{totalPages}</span> · Menampilkan{' '}
            <span className="text-zinc-200">{start}–{end}</span> dari{' '}
            <span className="text-zinc-200">{totalPhotosCount}</span> foto
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={isLoadingPage || currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 bg-[#14141b] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Sebelumnya</span>
            </button>

            {paginationItems.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`pg-dots-${idx}`} className="px-2 text-xs text-zinc-500">
                  …
                </span>
              ) : (
                <button
                  key={`pg-${item}`}
                  type="button"
                  disabled={isLoadingPage}
                  onClick={() => handlePageChange(item)}
                  className={`h-9 min-w-[36px] rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                    item === currentPage
                      ? 'bg-amber-500 text-zinc-950'
                      : 'border border-white/10 bg-[#14141b] text-zinc-300 hover:border-amber-400/50'
                  }`}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              disabled={isLoadingPage || currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 bg-[#14141b] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col">
      {!isClientLocked && (
        <RealtimeOrderBanner
          order={alertOrder}
          onDismiss={() => setAlertOrder(null)}
          onInspectOrder={() => {
            handleSafeModeChange('photographer');
            setAlertOrder(null);
            setTimeout(() => {
              document
                .getElementById('antrean-pesanan')
                ?.scrollIntoView({ behavior: 'smooth' });
            }, 80);
          }}
        />
      )}

      <Header
        mode={mode}
        onModeChange={handleSafeModeChange}
        selectedCount={selectedPhotos.length}
        pendingOrdersCount={pendingOrdersCount}
        onOpenCheckout={() => setIsCheckoutOpen(true)}
        hidePhotographerTab={isClientLocked}
      />

      <div className="flex-1">
        {mode === 'client' || isClientLocked ? (
          <>
            <ClientGallery
              photos={photos}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onSelectMany={handleSelectMany}
              onClearSelection={() => setSelectedIds([])}
              onOpenPreview={setPreviewPhoto}
              onLoadMore={() => handlePageChange(currentPage + 1)}
              hasMore={hasMorePhotos}
              isLoading={isLoadingPage || isInitialLoading}
            />
            {renderPaginationBar()}
          </>
        ) : !isAdminUnlocked ? (
          <div className="mx-auto flex min-h-[65vh] max-w-sm flex-col items-center justify-center px-4">
            <form
              onSubmit={handleAdminLogin}
              className="w-full space-y-5 rounded-2xl border border-white/[0.08] bg-[#0e0e13] p-7 text-center"
            >
              <img
                src="/logo.png"
                alt="ALAKO FOTO"
                className="mx-auto h-14 w-14 rounded-lg object-contain"
              />
              <div>
                <h2 className="font-display text-2xl font-semibold text-zinc-50">
                  Dashboard Fotografer
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Masukkan PIN admin untuk mengelola galeri, foto, dan pesanan dari HP maupun laptop.
                </p>
              </div>

              <div className="space-y-2 text-left">
                <input
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError('');
                  }}
                  placeholder="Masukkan PIN Admin"
                  autoFocus
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#14141b] px-4 text-center font-mono-tabular text-base tracking-[0.3em] text-zinc-100 outline-none focus:border-amber-400/60"
                />
                {pinError && (
                  <p className="text-center text-xs text-rose-400">{pinError}</p>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-amber-500 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
              >
                Masuk Dashboard
              </button>
            </form>
          </div>
        ) : (
          <div className="relative">
            <div className="mx-auto flex max-w-[1320px] justify-end px-4 pt-3 sm:px-6">
              <button
                type="button"
                onClick={handleAdminLogout}
                className="text-xs text-zinc-400 hover:text-amber-300 transition-colors"
              >
                Kunci Dashboard (Logout)
              </button>
            </div>
            <PhotographerDashboard
              photos={photos}
              orders={orders}
              paymentSettings={paymentSettings}
              notificationPermission={notificationPermission}
              onRequestNotificationPermission={handleRequestPermission}
              onPublishPhotos={handlePublishPhotos}
              onDeletePhoto={handleDeletePhoto}
              onClearAllPhotos={handleClearAllPhotos}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onSavePaymentSettings={handleSavePaymentSettings}
              onResetDemo={handleResetDemo}
            />
            {renderPaginationBar()}
          </div>
        )}
      </div>

      <footer className="border-t border-white/[0.06] py-6 text-center text-xs text-zinc-500">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>Alako Foto · Layanan Preview &amp; Lisensi Foto Hi-Res Profesional</span>
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <PWAInstallButton />
            </div>
            <span>Tersinkronisasi dengan Supabase</span>
          </div>
        </div>
      </footer>

      {mode === 'client' && (
        <FloatingCartBar
          selectedCount={selectedPhotos.length}
          totalAmount={totalAmount}
          onClear={() => setSelectedIds([])}
          onCheckout={() => setIsCheckoutOpen(true)}
        />
      )}

      <LightboxModal
        photo={previewPhoto}
        photos={photos}
        isSelected={previewPhoto ? selectedIds.includes(previewPhoto.id) : false}
        onClose={() => setPreviewPhoto(null)}
        onNavigate={setPreviewPhoto}
        onToggleSelect={handleToggleSelect}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        selectedPhotos={selectedPhotos}
        totalAmount={totalAmount}
        paymentSettings={paymentSettings}
        onClose={() => setIsCheckoutOpen(false)}
        onConfirmPayment={handleConfirmPayment}
        onGoToPhotographerView={() => handleSafeModeChange('photographer')}
      />

      <OfflineIndicator />
    </div>
  );
}