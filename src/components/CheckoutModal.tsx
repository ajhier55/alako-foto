import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  QrCode,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  EWalletMethod,
  OrderItem,
  PaymentSettings,
  PhotoItem,
} from '../types/alako';
import { formatRupiah } from '../services/storageService';

interface CheckoutModalProps {
  isOpen: boolean;
  selectedPhotos: PhotoItem[];
  totalAmount: number;
  paymentSettings: PaymentSettings;
  onClose: () => void;
  onConfirmPayment: (payload: {
    clientName: string;
    whatsapp: string;
    email: string;
    paymentMethod: EWalletMethod;
  }) => OrderItem;
  onGoToPhotographerView: () => void;
}

const WALLET_METHODS: Exclude<EWalletMethod, 'QRIS'>[] = [
  'DANA',
  'OVO',
  'GoPay',
  'ShopeePay',
];

// Deterministic crisp QR pattern SVG for QRIS preview
const QR_MATRIX: number[][] = [
  [1,1,1,1,1,1,1,0,1,0,1,1,0,0,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,1,0,0,1,1,0,1,0,1,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,0,1,1,0,1,0,0,1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1,0,0,1,0,1,1,0,1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1,0,1,0,1,0,1,0,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,1,0,1,1,0,0,1,0,1,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
  [0,0,0,0,0,0,0,0,1,1,0,1,0,0,0,0,0,0,0,0,0],
  [1,0,1,1,0,1,1,1,0,1,1,0,1,1,0,1,1,0,1,0,1],
  [0,1,0,1,1,0,0,1,1,0,0,1,0,1,1,0,1,1,0,1,0],
  [1,1,0,0,1,1,1,0,1,0,1,1,1,0,0,1,0,1,1,0,1],
  [0,1,1,0,0,1,0,1,0,1,0,0,1,1,0,0,1,0,1,1,0],
  [1,0,1,1,1,0,1,0,1,1,0,1,0,0,1,1,0,1,0,1,1],
  [0,0,0,0,0,0,0,0,1,0,1,0,1,1,0,1,0,0,1,0,0],
  [1,1,1,1,1,1,1,0,0,1,1,0,1,0,1,0,1,1,0,1,1],
  [1,0,0,0,0,0,1,0,1,0,0,1,0,1,1,1,0,0,1,0,0],
  [1,0,1,1,1,0,1,0,1,1,1,0,1,0,0,1,1,0,1,1,1],
  [1,0,1,1,1,0,1,0,0,1,0,1,1,1,0,0,1,1,0,1,0],
  [1,0,1,1,1,0,1,0,1,0,1,1,0,0,1,1,0,0,1,0,1],
  [1,0,0,0,0,0,1,0,1,1,0,0,1,1,0,1,1,0,0,1,0],
  [1,1,1,1,1,1,1,0,0,1,1,1,0,1,1,0,1,1,1,0,1],
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  selectedPhotos,
  totalAmount,
  paymentSettings,
  onClose,
  onConfirmPayment,
  onGoToPhotographerView,
}) => {
  const [clientName, setClientName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<EWalletMethod>('QRIS');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<OrderItem | null>(null);

  if (!isOpen) return null;

  const walletOptions = [
    {
      id: 'QRIS' as EWalletMethod,
      label: 'QRIS',
      accountNumber: paymentSettings.qrisNmid,
      accountName: paymentSettings.qrisMerchantName || 'ALAKO FOTO STUDIO',
      instruction:
        'Scan kode QRIS melalui aplikasi bank atau e-wallet apa saja.',
    },
    ...WALLET_METHODS.filter((w) => paymentSettings.wallets[w]?.enabled).map(
      (w) => ({
        id: w as EWalletMethod,
        label: w,
        accountNumber: paymentSettings.wallets[w].accountNumber,
        accountName: paymentSettings.wallets[w].accountName,
        instruction: `Transfer ke nomor ${w} di atas sesuai nominal tepat.`,
      })
    ),
  ];

  const activeWallet =
    walletOptions.find((w) => w.id === paymentMethod) ?? walletOptions[0];
  const effectiveMethod = activeWallet.id;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setErrorMsg('Mohon masukkan nama lengkap Anda.');
      return;
    }
    if (!whatsapp.trim() || whatsapp.replace(/\D/g, '').length < 9) {
      setErrorMsg('Mohon masukkan nomor WhatsApp aktif untuk pengiriman file hi-res.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Mohon masukkan alamat email yang valid.');
      return;
    }

    setErrorMsg(null);
    const created = onConfirmPayment({
      clientName,
      whatsapp,
      email,
      paymentMethod: effectiveMethod,
    });
    setSubmittedOrder(created);
  };

  const handleCloseModal = () => {
    setSubmittedOrder(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d12] shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.08] bg-[#0d0d12]/95 px-6 py-4 backdrop-blur">
          <div>
            <h2
              id="checkout-modal-title"
              className="font-display text-2xl font-semibold text-zinc-50"
            >
              {submittedOrder ? 'Konfirmasi Pembayaran Terkirim' : 'Checkout Foto Hi-Res'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              {submittedOrder
                ? `Kode Pesanan ${submittedOrder.orderCode}`
                : `${selectedPhotos.length} foto terpilih · Pengiriman link original tanpa watermark`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Tutup modal checkout"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submittedOrder ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold text-zinc-100">
                Terima Kasih, {submittedOrder.clientName}
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
                Notifikasi pembayaran Anda via <strong className="text-zinc-200">{submittedOrder.paymentMethod}</strong> telah dikirim secara real-time ke fotografer. File hi-res akan dikirim ke WhatsApp{' '}
                <span className="font-mono-tabular text-zinc-200">{submittedOrder.whatsapp}</span> setelah verifikasi.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#13131a] p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Kode Pesanan</span>
                <span className="font-mono-tabular font-semibold text-amber-400">
                  {submittedOrder.orderCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-zinc-400">Kode Foto</span>
                <span className="font-mono-tabular text-right text-zinc-200">
                  {submittedOrder.photoCodes.join(', ')}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                <span className="text-zinc-400">Total Pembayaran</span>
                <span className="font-mono-tabular text-base font-bold text-zinc-100">
                  {formatRupiah(submittedOrder.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  handleCloseModal();
                  onGoToPhotographerView();
                }}
                className="flex-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
              >
                Lihat Antrean di Dashboard Fotografer
              </button>
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex-1 rounded-lg bg-amber-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
              >
                Kembali ke Galeri
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Selected Items Summary */}
            <div className="rounded-xl border border-white/[0.08] bg-[#13131a] p-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-zinc-400">
                  Ringkasan Foto Dipilih ({selectedPhotos.length})
                </span>
                <span className="font-mono-tabular text-lg font-bold text-amber-400">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
              <p className="mt-2 font-mono-tabular text-xs leading-relaxed text-zinc-300">
                {selectedPhotos.map((p) => p.code).join(' · ')}
              </p>
            </div>

            {/* Client Contact Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-zinc-200">
                Data Penerima File Hi-Res
              </h3>

              <div>
                <label htmlFor="client-name" className="block text-xs font-medium text-zinc-400">
                  Nama Lengkap Klien
                </label>
                <input
                  id="client-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Contoh: Dinda Permata"
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#14141b] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="client-wa" className="block text-xs font-medium text-zinc-400">
                    Nomor WhatsApp Aktif
                  </label>
                  <input
                    id="client-wa"
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#14141b] px-3.5 py-2.5 font-mono-tabular text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="client-email" className="block text-xs font-medium text-zinc-400">
                    Alamat Email
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#14141b] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* E-Wallet Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-200">
                  Metode Pembayaran E-Wallet
                </h3>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                  <Wallet className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Instan &amp; Manual Verifikasi</span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {walletOptions.map((wallet) => {
                  const active = wallet.id === effectiveMethod;
                  return (
                    <button
                      key={wallet.id}
                      type="button"
                      onClick={() => setPaymentMethod(wallet.id)}
                      className={`h-11 rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap ${
                        active
                          ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                          : 'border-white/10 bg-[#14141b] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {wallet.label}
                    </button>
                  );
                })}
              </div>

              {/* Payment Instructions & QR / Copyable Account */}
              <div className="rounded-xl border border-amber-500/25 bg-[#13120f] p-4 sm:p-5">
                {effectiveMethod === 'QRIS' ? (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="shrink-0 rounded-xl bg-white p-3 shadow-md">
                      {paymentSettings.qrisImageUrl ? (
                        <img
                          src={paymentSettings.qrisImageUrl}
                          alt={`Kode QRIS ${activeWallet.accountName}`}
                          className="h-36 w-36 object-contain"
                        />
                      ) : (
                        <svg
                          viewBox="0 0 21 21"
                          className="h-36 w-36 text-zinc-950"
                          role="img"
                          aria-label={`Kode QRIS ${activeWallet.accountName}`}
                        >
                          <rect width="21" height="21" fill="#ffffff" />
                          {QR_MATRIX.map((row, y) =>
                            row.map((cell, x) =>
                              cell === 1 ? (
                                <rect
                                  key={`${x}-${y}`}
                                  x={x}
                                  y={y}
                                  width={1}
                                  height={1}
                                  fill="#09090b"
                                />
                              ) : null
                            )
                          )}
                        </svg>
                      )}
                    </div>

                    <div className="flex-1 space-y-2.5 text-center sm:text-left">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{activeWallet.accountName}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-300">
                        {activeWallet.instruction}
                      </p>
                      {activeWallet.accountNumber.trim() && (
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                          <span className="font-mono-tabular text-xs text-zinc-400">
                            {activeWallet.accountNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(activeWallet.accountNumber, 'qris-nmid')
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-500/40"
                          >
                            {copiedKey === 'qris-nmid' ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                <span className="text-emerald-300">Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Salin NMID</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-zinc-400">
                          Nomor Tujuan {activeWallet.label} · {activeWallet.accountName}
                        </p>
                        <p className="mt-1 font-mono-tabular text-xl font-bold tracking-wide text-zinc-50">
                          {activeWallet.accountNumber}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(
                            activeWallet.accountNumber.replace(/\D/g, ''),
                            'wallet-num'
                          )
                        }
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
                      >
                        {copiedKey === 'wallet-num' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span>Nomor Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Salin Nomor</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs">
                      <span className="text-zinc-400">{activeWallet.instruction}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(String(totalAmount), 'nominal')}
                        className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-amber-400 hover:text-amber-300 shrink-0 ml-2"
                      >
                        <span>{formatRupiah(totalAmount)}</span>
                        {copiedKey === 'nominal' ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {errorMsg}
              </p>
            )}

            <div className="space-y-3 pt-1">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Saya Sudah Bayar / Konfirmasi Pembayaran</span>
              </button>
              <p className="text-center text-[11px] text-zinc-500">
                Fotografer akan langsung menerima notifikasi verifikasi untuk mengirim link hi-res.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
