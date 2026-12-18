import { createClient } from '@supabase/supabase-js';
import {
  CreateOrderInput,
  OrderItem,
  OrderStatus,
  PaymentSettings,
  PhotoItem,
  RealtimeOrderEvent,
} from '../types/alako';

const STORAGE_KEYS = {
  PHOTOS: 'alako_foto_photos_v2',
  ORDERS: 'alako_foto_orders_v2',
  PAYMENT_SETTINGS: 'alako_foto_payment_settings_v2',
};

const CHANNEL_NAME = 'alako_foto_realtime_channel';
const MAX_LOCAL_PHOTOS = 100;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function getNextPhotoCode(existingPhotos: PhotoItem[] = []): string {
  const list = existingPhotos.length > 0 ? existingPhotos : readLocal<PhotoItem[]>(STORAGE_KEYS.PHOTOS, []);
  let maxNum = 0;

  for (const item of list) {
    const match = item.code?.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }

  const nextNumber = String(maxNum + 1).padStart(3, '0');
  return `ALK-${nextNumber}`;
}

export function buildWhatsAppDeliveryUrl(order: OrderItem): string {
  const cleanPhone = (order.whatsapp || '').replace(/[^0-9]/g, '');
  const normalizedPhone = cleanPhone.startsWith('0')
    ? `62${cleanPhone.slice(1)}`
    : cleanPhone;

  const codes = order.photoCodes?.length ? order.photoCodes.join(', ') : '-';
  const total = formatRupiah(order.totalAmount || 0);

  const message = [
    `Halo Kak ${order.clientName || 'Klien'}, terima kasih atas pesanannya di *Alako Foto*!`,
    ``,
    `Detail Pesanan *${order.orderCode}*:`,
    `• Kode Foto: ${codes}`,
    `• Metode Bayar: ${order.paymentMethod}`,
    `• Total: ${total}`,
    ``,
    `Pembayaran sudah kami terima. Berikut link file *hi-res* Anda: [Masukkan Link Google Drive / Folder Hi-Res di sini]`,
  ].join('\n');

  const encodedText = encodeURIComponent(message);
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  qrisMerchantName: 'ALAKO FOTO',
  qrisNmid: '',
  qrisImageUrl: null,
  wallets: {
    DANA: { enabled: true, accountNumber: '', accountName: 'Alako Foto' },
    OVO: { enabled: true, accountNumber: '', accountName: 'Alako Foto' },
    GoPay: { enabled: true, accountNumber: '', accountName: 'Alako Foto' },
    ShopeePay: { enabled: true, accountNumber: '', accountName: 'Alako Foto' },
  },
};

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const byteString = atob(parts[1]);
    const len = byteString.length;
    const u8arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      u8arr[i] = byteString.charCodeAt(i);
    }
    return new Blob([u8arr], { type: mime });
  } catch {
    return null;
  }
}

function mapRowToPhoto(row: Record<string, unknown>): PhotoItem {
  return {
    id: String(row.id ?? `photo-${Date.now()}`),
    code: String(row.code ?? 'ALK-001'),
    title: String(row.title ?? String(row.code ?? 'Foto Preview')),
    sessionName: String(row.session_name ?? row.album ?? 'Sesi Foto'),
    category: String(row.category ?? 'Umum'),
    previewUrl: String(row.preview_url ?? ''),
    price: Number(row.price ?? 25000),
    width: Number(row.width ?? 800),
    height: Number(row.height ?? 600),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    compressedSizeKB:
      typeof row.compressed_size_kb === 'number' ? row.compressed_size_kb : undefined,
  };
}

function mapRowToOrder(row: Record<string, unknown>): OrderItem {
  return {
    id: String(row.id ?? `ord-${Date.now()}`),
    orderCode: String(row.order_code ?? `ALK-${Math.floor(1000 + Math.random() * 9000)}`),
    clientName: String(row.client_name ?? 'Klien'),
    whatsapp: String(row.whatsapp ?? row.client_contact ?? ''),
    email: String(row.email ?? ''),
    paymentMethod: (String(
      row.payment_method ?? 'QRIS'
    ) as CreateOrderInput['paymentMethod']),
    photoIds: Array.isArray(row.photo_ids) ? (row.photo_ids as string[]) : [],
    photoCodes: Array.isArray(row.photo_codes) ? (row.photo_codes as string[]) : [],
    totalAmount: Number(row.total_amount ?? row.total_price ?? 0),
    status: (String(row.status ?? 'pending_verification') as OrderStatus),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
  };
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Abaikan jika kuota localStorage penuh
  }
}

function broadcastLocal(event: RealtimeOrderEvent): void {
  try {
    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage(event);
      bc.close();
    }
  } catch {
    // Abaikan jika tidak didukung
  }
}

export const storageService = {
  getPhotos(): PhotoItem[] {
    return readLocal<PhotoItem[]>(STORAGE_KEYS.PHOTOS, []);
  },

  getPhotosPage(page: number, pageSize: number = 50): { photos: PhotoItem[]; total: number; hasMore: boolean } {
    const all = this.getPhotos();
    const total = all.length;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const photos = all.slice(start, end);
    const hasMore = end < total;
    return { photos, total, hasMore };
  },

  async getPhotosPageFromServer(page: number, pageSize: number = 50): Promise<{ photos: PhotoItem[]; total: number; hasMore: boolean }> {
    if (!supabase) {
      const all = this.getPhotos();
      const total = all.length;
      const start = (page - 1) * pageSize;
      const end = start + pageSize;
      const photos = all.slice(start, end);
      const hasMore = end < total;
      return { photos, total, hasMore };
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await supabase
      .from('photos')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error || !data) {
      const all = this.getPhotos();
      const total = all.length;
      const start = (page - 1) * pageSize;
      const end = start + pageSize;
      const photos = all.slice(start, end);
      const hasMore = end < total;
      return { photos, total, hasMore };
    }

    const mappedPhotos = data.map((r) => mapRowToPhoto(r as Record<string, unknown>));
    const total = count ?? 0;
    const hasMore = from + mappedPhotos.length < total;
    return { photos: mappedPhotos, total, hasMore };
  },

  async addPhotos(
    newPhotos: PhotoItem[],
    onProgress?: (done: number, total: number) => void
  ): Promise<PhotoItem[]> {
    const BATCH_SIZE = 4;
    let done = 0;

    if (supabase) {
      for (let i = 0; i < newPhotos.length; i += BATCH_SIZE) {
        const batch = newPhotos.slice(i, i + BATCH_SIZE);

        await Promise.all(
          batch.map(async (item) => {
            if (item.previewUrl.startsWith('data:')) {
              const blob = dataUrlToBlob(item.previewUrl);
              if (blob) {
                const fileName = `${item.code}-${Date.now()}-${Math.random()
                  .toString(36)
                  .slice(2, 6)}.jpg`.replace(/[^a-zA-Z0-9._-]/g, '_');

                const { data: uploadData, error: uploadError } = await supabase.storage
                  .from('previews')
                  .upload(fileName, blob, {
                    contentType: blob.type || 'image/jpeg',
                    cacheControl: '31536000',
                    upsert: false,
                  });

                if (!uploadError && uploadData) {
                  const { data: urlData } = supabase.storage
                    .from('previews')
                    .getPublicUrl(fileName);
                  item.previewUrl = urlData.publicUrl;
                } else {
                  console.warn('Upload preview ke Supabase Storage gagal:', uploadError?.message);
                }
              }
            }

            const { error } = await supabase.from('photos').upsert({
              id: item.id,
              code: item.code,
              title: item.title,
              session_name: item.sessionName,
              album: item.sessionName,
              category: item.category,
              preview_url: item.previewUrl,
              price: item.price,
              width: item.width,
              height: item.height,
              compressed_size_kb: item.compressedSizeKB ?? null,
              created_at: item.createdAt,
            });

            if (error) {
              console.warn('Gagal simpan foto ke Supabase:', error.message);
            }

            done += 1;
            onProgress?.(done, newPhotos.length);
          })
        );
      }
    }

    const current = this.getPhotos();
    const merged = [...newPhotos, ...current].slice(0, MAX_LOCAL_PHOTOS);
    writeLocal(STORAGE_KEYS.PHOTOS, merged);
    broadcastLocal({ type: 'PHOTOS_UPDATED', timestamp: Date.now() });
    return merged;
  },

  deletePhoto(photoId: string): PhotoItem[] {
    const filtered = this.getPhotos().filter((p) => p.id !== photoId);
    writeLocal(STORAGE_KEYS.PHOTOS, filtered);
    broadcastLocal({ type: 'PHOTOS_UPDATED', timestamp: Date.now() });

    if (supabase) {
      void supabase.from('photos').delete().eq('id', photoId);
    }

    return filtered;
  },

  async clearAllPhotos(): Promise<PhotoItem[]> {
    if (supabase) {
      const { data: rows } = await supabase.from('photos').select('preview_url');
      if (rows && rows.length > 0) {
        const marker = '/storage/v1/object/public/previews/';
        const fileNames = rows
          .map((r) => String(r.preview_url ?? ''))
          .filter((url) => url.includes(marker))
          .map((url) => url.split(marker)[1])
          .filter(Boolean);

        // Hapus file storage per batch agar aman untuk ribuan file
        const REMOVE_BATCH = 100;
        for (let i = 0; i < fileNames.length; i += REMOVE_BATCH) {
          const chunk = fileNames.slice(i, i + REMOVE_BATCH);
          const { error: storageError } = await supabase.storage
            .from('previews')
            .remove(chunk);
          if (storageError) {
            console.warn('Gagal menghapus file preview di Storage:', storageError.message);
          }
        }
      }

      const { error } = await supabase.from('photos').delete().not('id', 'is', null);
      if (error) {
        console.warn('Gagal menghapus seluruh foto di Supabase:', error.message);
        throw new Error(error.message);
      }
    }

    writeLocal(STORAGE_KEYS.PHOTOS, []);
    broadcastLocal({ type: 'PHOTOS_UPDATED', timestamp: Date.now() });
    return [];
  },

  getOrders(): OrderItem[] {
    return readLocal<OrderItem[]>(STORAGE_KEYS.ORDERS, []);
  },

  createOrder(input: CreateOrderInput): OrderItem {
    const now = new Date().toISOString();
    const order: OrderItem = {
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `ord-${Date.now()}`,
      orderCode: `ALK-${String(Math.floor(1000 + Math.random() * 9000))}`,
      clientName: input.clientName,
      whatsapp: input.whatsapp,
      email: input.email,
      paymentMethod: input.paymentMethod,
      photoIds: input.photoIds,
      photoCodes: input.photoCodes,
      totalAmount: input.totalAmount,
      status: 'pending_verification',
      createdAt: now,
      updatedAt: now,
    };

    const nextOrders = [order, ...this.getOrders()];
    writeLocal(STORAGE_KEYS.ORDERS, nextOrders);
    broadcastLocal({ type: 'NEW_ORDER', order, timestamp: Date.now() });

    if (supabase) {
      void supabase
        .from('orders')
        .insert({
          id: order.id,
          order_code: order.orderCode,
          client_name: order.clientName,
          whatsapp: order.whatsapp,
          client_contact: order.whatsapp || order.email,
          email: order.email,
          payment_method: order.paymentMethod,
          photo_ids: order.photoIds,
          photo_codes: order.photoCodes,
          total_amount: order.totalAmount,
          total_price: order.totalAmount,
          status: order.status,
          created_at: order.createdAt,
          updated_at: order.updatedAt,
        })
        .then(({ error }) => {
          if (error) {
            console.warn('Gagal insert order ke Supabase:', error.message);
          }
        });
    }

    return order;
  },

  updateOrderStatus(orderId: string, status: OrderStatus): OrderItem[] {
    const now = new Date().toISOString();
    const updated = this.getOrders().map((order) =>
      order.id === orderId ? { ...order, status, updatedAt: now } : order
    );
    writeLocal(STORAGE_KEYS.ORDERS, updated);
    broadcastLocal({ type: 'ORDER_UPDATED', timestamp: Date.now() });

    if (supabase) {
      void supabase
        .from('orders')
        .update({ status, updated_at: now })
        .eq('id', orderId);
    }

    return updated;
  },

  getPaymentSettings(): PaymentSettings {
    return readLocal<PaymentSettings>(
      STORAGE_KEYS.PAYMENT_SETTINGS,
      DEFAULT_PAYMENT_SETTINGS
    );
  },

  savePaymentSettings(next: PaymentSettings): PaymentSettings {
    writeLocal(STORAGE_KEYS.PAYMENT_SETTINGS, next);
    broadcastLocal({ type: 'SETTINGS_UPDATED', timestamp: Date.now() });

    if (supabase) {
      void supabase
        .from('payment_settings')
        .upsert({
          id: 'default',
          data: next,
          updated_at: new Date().toISOString(),
        })
        .then(({ error }) => {
          if (error) {
            console.warn('Gagal simpan pengaturan e-wallet ke Supabase:', error.message);
          }
        });
    }

    return next;
  },

  resetDemoData(): {
    photos: PhotoItem[];
    orders: OrderItem[];
    paymentSettings: PaymentSettings;
  } {
    writeLocal(STORAGE_KEYS.PHOTOS, []);
    writeLocal(STORAGE_KEYS.ORDERS, []);
    writeLocal(STORAGE_KEYS.PAYMENT_SETTINGS, DEFAULT_PAYMENT_SETTINGS);
    broadcastLocal({ type: 'PHOTOS_UPDATED', timestamp: Date.now() });
    broadcastLocal({ type: 'ORDER_UPDATED', timestamp: Date.now() });
    broadcastLocal({ type: 'SETTINGS_UPDATED', timestamp: Date.now() });
    return {
      photos: [],
      orders: [],
      paymentSettings: DEFAULT_PAYMENT_SETTINGS,
    };
  },

  initializeDemoData(): PhotoItem[] {
    const existing = this.getPhotos();
    if (existing.length > 0) {
      return existing;
    }

    const demoPhotos: PhotoItem[] = [
      {
        id: 'demo-1',
        code: 'ALK-001',
        title: 'Golden Hour Wedding',
        sessionName: 'Pernikahan Adinda & Rizky',
        category: 'Pernikahan',
        previewUrl: '/photo_wedding_golden_hour_1797175391560.jpg',
        price: 50000,
        width: 1200,
        height: 800,
        createdAt: new Date('2024-01-15').toISOString(),
      },
      {
        id: 'demo-2',
        code: 'ALK-002',
        title: 'Street Fashion Portrait',
        sessionName: 'Fashion Week Jakarta',
        category: 'Fashion',
        previewUrl: '/photo_street_fashion_1797175393376.jpg',
        price: 45000,
        width: 800,
        height: 1200,
        createdAt: new Date('2024-02-20').toISOString(),
      },
      {
        id: 'demo-3',
        code: 'ALK-003',
        title: 'Intimate Akad Moment',
        sessionName: 'Akad Nikah Sarah & Budi',
        category: 'Pernikahan',
        previewUrl: '/photo_intimate_akad_1797175392219.jpg',
        price: 55000,
        width: 1200,
        height: 800,
        createdAt: new Date('2024-03-10').toISOString(),
      },
      {
        id: 'demo-4',
        code: 'ALK-004',
        title: 'Graduation Celebration',
        sessionName: 'Wisuda Teknik Informatika',
        category: 'Event',
        previewUrl: '/photo_graduation_celebration_1797175391199.jpg',
        price: 40000,
        width: 1200,
        height: 800,
        createdAt: new Date('2024-04-05').toISOString(),
      },
      {
        id: 'demo-5',
        code: 'ALK-005',
        title: 'Editorial Portrait',
        sessionName: 'Majalah Lifestyle Edisi 12',
        category: 'Potret',
        previewUrl: '/photo_editorial_portrait_1797175393084.jpg',
        price: 60000,
        width: 800,
        height: 1200,
        createdAt: new Date('2024-05-12').toISOString(),
      },
      {
        id: 'demo-6',
        code: 'ALK-006',
        title: 'Corporate Gala Dinner',
        sessionName: 'Annual Dinner PT. Maju Jaya',
        category: 'Corporate',
        previewUrl: '/photo_corporate_gala_1797175392697.jpg',
        price: 50000,
        width: 1200,
        height: 800,
        createdAt: new Date('2024-06-18').toISOString(),
      },
    ];

    writeLocal(STORAGE_KEYS.PHOTOS, demoPhotos);
    broadcastLocal({ type: 'PHOTOS_UPDATED', timestamp: Date.now() });
    return demoPhotos;
  },

  async syncFromCloud(): Promise<{
    photos?: PhotoItem[];
    orders?: OrderItem[];
    paymentSettings?: PaymentSettings;
  }> {
    if (!supabase) return {};

    const result: {
      photos?: PhotoItem[];
      orders?: OrderItem[];
      paymentSettings?: PaymentSettings;
    } = {};

    const { data: photoRows, error: photoErr } = await supabase
      .from('photos')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (!photoErr && photoRows) {
      const mappedPhotos = photoRows.map((r) =>
        mapRowToPhoto(r as Record<string, unknown>)
      );
      writeLocal(STORAGE_KEYS.PHOTOS, mappedPhotos);
      result.photos = mappedPhotos;
    }

    const { data: orderRows, error: orderErr } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (!orderErr && orderRows) {
      const mappedOrders = orderRows.map((r) =>
        mapRowToOrder(r as Record<string, unknown>)
      );
      writeLocal(STORAGE_KEYS.ORDERS, mappedOrders);
      result.orders = mappedOrders;
    }

    const { data: settingsRow, error: settingsErr } = await supabase
      .from('payment_settings')
      .select('data')
      .eq('id', 'default')
      .maybeSingle();

    if (!settingsErr && settingsRow?.data) {
      const mappedSettings = settingsRow.data as PaymentSettings;
      writeLocal(STORAGE_KEYS.PAYMENT_SETTINGS, mappedSettings);
      result.paymentSettings = mappedSettings;
    }

    return result;
  },

  subscribe(callback: (event: RealtimeOrderEvent) => void): () => void {
    const handlers = new Set<(event: RealtimeOrderEvent) => void>([callback]);

    let bc: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        bc = new BroadcastChannel(CHANNEL_NAME);
        bc.onmessage = (ev: MessageEvent<RealtimeOrderEvent>) => {
          if (ev.data?.type) {
            handlers.forEach((fn) => fn(ev.data));
          }
        };
      }
    } catch {
      // Abaikan
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.PHOTOS) {
        handlers.forEach((fn) =>
          fn({ type: 'PHOTOS_UPDATED', timestamp: Date.now() })
        );
      } else if (e.key === STORAGE_KEYS.ORDERS) {
        handlers.forEach((fn) =>
          fn({ type: 'ORDER_UPDATED', timestamp: Date.now() })
        );
      } else if (e.key === STORAGE_KEYS.PAYMENT_SETTINGS) {
        handlers.forEach((fn) =>
          fn({ type: 'SETTINGS_UPDATED', timestamp: Date.now() })
        );
      }
    };
    window.addEventListener('storage', onStorage);

    let realtimeChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    if (supabase) {
      realtimeChannel = supabase
        .channel('storage-service-sync')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'orders' },
          (payload) => {
            const incoming = mapRowToOrder(payload.new as Record<string, unknown>);
            const existing = this.getOrders();
            if (!existing.some((o) => o.id === incoming.id)) {
              writeLocal(STORAGE_KEYS.ORDERS, [incoming, ...existing]);
              handlers.forEach((fn) =>
                fn({ type: 'NEW_ORDER', order: incoming, timestamp: Date.now() })
              );
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'orders' },
          (payload) => {
            const updatedOrder = mapRowToOrder(payload.new as Record<string, unknown>);
            const next = this.getOrders().map((o) =>
              o.id === updatedOrder.id ? updatedOrder : o
            );
            writeLocal(STORAGE_KEYS.ORDERS, next);
            handlers.forEach((fn) =>
              fn({ type: 'ORDER_UPDATED', order: updatedOrder, timestamp: Date.now() })
            );
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'photos' },
          () => {
            void this.syncFromCloud().then((synced) => {
              if (synced.photos) {
                handlers.forEach((fn) =>
                  fn({ type: 'PHOTOS_UPDATED', timestamp: Date.now() })
                );
              }
            });
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'payment_settings' },
          () => {
            void this.syncFromCloud().then((synced) => {
              if (synced.paymentSettings) {
                handlers.forEach((fn) =>
                  fn({ type: 'SETTINGS_UPDATED', timestamp: Date.now() })
                );
              }
            });
          }
        )
        .subscribe();
    }

    return () => {
      handlers.clear();
      if (bc) bc.close();
      window.removeEventListener('storage', onStorage);
      if (supabase && realtimeChannel) {
        void supabase.removeChannel(realtimeChannel);
      }
    };
  },
};