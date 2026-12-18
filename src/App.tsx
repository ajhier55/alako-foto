/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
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
  const [hasMorePhotos, setHasMorePhotos] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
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

  // Load initial photos from server
  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const page = await storageService.getPhotosPageFromServer(1, 50);
        if (!cancelled) {
          setPhotos(page.photos);
          setHasMorePhotos(page.hasMore);
          setCurrentPage(1);
        }
      } catch {
        const localPage = storageService.getPhotosPage(1, 50);
        if (!cancelled) {
          setPhotos(localPage.photos);
          setHasMorePhotos(localPage.hasMore);
        }
      } finally {
        if (!cancelled) setIsInitialLoading(false);
      }
    }
    loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  // Subscribe to real-time updates
  useEffect(() => {
    void storageService.syncFromCloud().then(async (synced) => {
      if (synced.photos) {
        const page = await storageService.getPhotosPageFromServer(1, 50);
        setPhotos(page.photos);
        setHasMorePhotos(page.hasMore);
        setCurrentPage(1);
      }
      if (synced.orders) setOrders(synced.orders);
      if (synced.paymentSettings) setPaymentSettings(synced.paymentSettings);
    });
    const unsubscribe = storageService.subscribe((event) => {
      if (event.type === 'PHOTOS_UPDATED') {
        void storageService.getPhotosPageFromServer(1, 50).then((page) => {
          setPhotos(page.photos);
          setHasMorePhotos(page.hasMore);
          setCurrentPage(1);
        });
      } else if (event.type === 'SETTINGS_UPDATED') {
        setPaymentSettings(storageService.getPaymentSettings());
      } else if (event.type === 'ORDER_UPDATED') {
        setOrders(storageService.getOrders());
      } else if (event.type === 'NEW_ORDER') {
        setOrders(storageService.getOrders());
        // Notifikasi pesanan baru hanya untuk fotografer (bukan klien)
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
  }, [isClientLocked]);

  const selectedPhotos = useMemo(() => {
    const idSet = new Set(selectedIds);
    return photos.filter((p) => idSet.has(p.id));
  }, [photos, selectedIds]);

  const totalAmount = useMemo(
    () => selectedPhotos.reduce((sum, p) => sum + p.price, 0),
    [selectedPhotos]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'pending_verification').length,
    [orders]
  );

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleLoadMorePhotos = async () => {
    setIsLoadingMore(true);
    const nextPage = currentPage + 1;
    try {
      const page = await storageService.getPhotosPageFromServer(nextPage, 50);
      setPhotos((prev) => [...prev, ...page.photos]);
      setHasMorePhotos(page.hasMore);
      setCurrentPage(nextPage);
    } catch {
      const page = storageService.getPhotosPage(nextPage, 50);
      setPhotos((prev) => [...prev, ...page.photos]);
      setHasMorePhotos(page.hasMore);
      setCurrentPage(nextPage);
    } finally {
      setIsLoadingMore(false);
    }
  };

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
    const updated = await storageService.addPhotos(newPhotos);
    setPhotos(updated.slice(0, 50));
    setHasMorePhotos(updated.length > 50);
    setCurrentPage(1);
  };

  const handleDeletePhoto = (photoId: string) => {
    const updated = storageService.deletePhoto(photoId);
    setPhotos(updated);
    setSelectedIds((prev) => prev.filter((id) => id !== photoId));
  };

  const handleClearAllPhotos = async (): Promise<void> => {
    await storageService.clearAllPhotos();
    setPhotos([]);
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
    const reset = storageService.resetDemoData();
    setPhotos(reset.photos);
    setOrders(reset.orders);
    setPaymentSettings(reset.paymentSettings);
    setSelectedIds([]);
    setAlertOrder(null);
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
          <ClientGallery
            photos={photos}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onSelectMany={setSelectedIds}
            onClearSelection={() => setSelectedIds([])}
            onOpenPreview={setPreviewPhoto}
            onLoadMore={handleLoadMorePhotos}
            hasMore={hasMorePhotos}
            isLoading={isLoadingMore}
          />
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