export type AppMode = 'client' | 'photographer';

export type EWalletMethod = 'QRIS' | 'DANA' | 'OVO' | 'GoPay' | 'ShopeePay';

export type OrderStatus =
  | 'pending_verification'
  | 'paid_ready_to_send'
  | 'delivered';

export interface PhotoItem {
  id: string;
  code: string;
  title: string;
  sessionName: string;
  category: string;
  previewUrl: string;
  price: number;
  width: number;
  height: number;
  createdAt: string;
  compressedSizeKB?: number;
}

export interface OrderItem {
  id: string;
  orderCode: string;
  clientName: string;
  whatsapp: string;
  email: string;
  paymentMethod: EWalletMethod;
  photoIds: string[];
  photoCodes: string[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderInput {
  clientName: string;
  whatsapp: string;
  email: string;
  paymentMethod: EWalletMethod;
  photoIds: string[];
  photoCodes: string[];
  totalAmount: number;
}

export interface EWalletAccountConfig {
  enabled: boolean;
  accountNumber: string;
  accountName: string;
}

export interface PaymentSettings {
  qrisMerchantName: string;
  qrisNmid: string;
  qrisImageUrl: string | null;
  wallets: Record<Exclude<EWalletMethod, 'QRIS'>, EWalletAccountConfig>;
}

export interface RealtimeOrderEvent {
  type: 'NEW_ORDER' | 'ORDER_UPDATED' | 'PHOTOS_UPDATED' | 'SETTINGS_UPDATED';
  order?: OrderItem;
  timestamp: number;
}
