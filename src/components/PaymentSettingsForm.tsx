import React, { useEffect, useRef, useState } from 'react';
import { Check, QrCode, Save, Trash2, Upload, Wallet } from 'lucide-react';
import { EWalletMethod, PaymentSettings } from '../types/alako';
import { compressImageToPreview } from '../services/imageCompression';

interface PaymentSettingsFormProps {
  settings: PaymentSettings;
  onSaveSettings: (next: PaymentSettings) => void;
}

const WALLET_KEYS: Exclude<EWalletMethod, 'QRIS'>[] = [
  'DANA',
  'OVO',
  'GoPay',
  'ShopeePay',
];

export const PaymentSettingsForm: React.FC<PaymentSettingsFormProps> = ({
  settings,
  onSaveSettings,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState<PaymentSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleUploadQrisImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pilih file gambar QRIS yang valid (PNG, JPG, atau WEBP).');
      return;
    }
    setErrorMsg(null);
    try {
      // Keep QR crisp enough for mobile payment scanners (600px, 85% quality)
      const compressed = await compressImageToPreview(file, 600, 0.85);
      setDraft((prev) => ({ ...prev, qrisImageUrl: compressed.previewUrl }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memproses gambar QRIS.'
      );
    }
  };

  const handleWalletChange = (
    wallet: Exclude<EWalletMethod, 'QRIS'>,
    field: 'enabled' | 'accountNumber' | 'accountName',
    value: boolean | string
  ) => {
    setDraft((prev) => ({
      ...prev,
      wallets: {
        ...prev.wallets,
        [wallet]: {
          ...prev.wallets[wallet],
          [field]: value,
        },
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      onSaveSettings(draft);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.'
      );
    }
  };

  return (
    <section
      id="pengaturan-pembayaran"
      className="rounded-2xl border border-white/[0.08] bg-[#0e0e13] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-zinc-50">
            Pengaturan Akun E-Wallet &amp; QRIS
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Atur gambar QRIS asli studio Anda serta nomor tujuan DANA, OVO, GoPay, dan ShopeePay yang tampil di Checkout Klien.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 shrink-0">
          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Langsung aktif saat disimpan</span>
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-6">
        {/* QRIS Configuration */}
        <div className="rounded-xl border border-white/[0.08] bg-[#13131a] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <QrCode className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span>Konfigurasi QRIS</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[200px_1fr]">
            {/* QR Preview & Upload */}
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white p-2.5">
                {draft.qrisImageUrl ? (
                  <img
                    src={draft.qrisImageUrl}
                    alt="Pratinjau QRIS Studio"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-center text-zinc-700 p-2">
                    <QrCode className="h-12 w-12 text-zinc-800" aria-hidden="true" />
                    <span className="text-[11px] font-medium leading-tight">
                      Menggunakan QR simulasi bawaan
                    </span>
                  </div>
                )}
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadQrisImage(file);
                  e.target.value = '';
                }}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{draft.qrisImageUrl ? 'Ganti QRIS' : 'Upload QRIS'}</span>
                </button>

                {draft.qrisImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, qrisImageUrl: null }))
                    }
                    aria-label="Hapus gambar QRIS"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Merchant Info */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="qris-merchant"
                  className="block text-xs font-medium text-zinc-400"
                >
                  Nama Merchant QRIS
                </label>
                <input
                  id="qris-merchant"
                  type="text"
                  value={draft.qrisMerchantName}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      qrisMerchantName: e.target.value,
                    }))
                  }
                  placeholder="Contoh: ALAKO FOTO STUDIO"
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#0d0d12] px-3.5 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="qris-nmid"
                  className="block text-xs font-medium text-zinc-400"
                >
                  NMID / ID Merchant (Opsional)
                </label>
                <input
                  id="qris-nmid"
                  type="text"
                  value={draft.qrisNmid}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, qrisNmid: e.target.value }))
                  }
                  placeholder="ID1026008841290"
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#0d0d12] px-3.5 font-mono-tabular text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <p className="text-xs leading-relaxed text-zinc-400">
                Unggah gambar/screenshot kode QRIS resmi dari GoPay Merchant, DANA Bisnis, ShopeePay Merchant, atau bank Anda agar klien dapat langsung memindainya saat checkout.
              </p>
            </div>
          </div>
        </div>

        {/* E-Wallet Numbers Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {WALLET_KEYS.map((walletKey) => {
            const cfg = draft.wallets[walletKey];
            return (
              <div
                key={walletKey}
                className={`rounded-xl border p-4 transition-colors ${
                  cfg.enabled
                    ? 'border-white/[0.1] bg-[#13131a]'
                    : 'border-white/[0.05] bg-[#0c0c10] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-zinc-100">
                    {walletKey}
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={cfg.enabled}
                      onChange={(e) =>
                        handleWalletChange(walletKey, 'enabled', e.target.checked)
                      }
                      className="h-4 w-4 rounded border-white/20 bg-zinc-900 accent-amber-500"
                    />
                    <span>Aktif di Checkout</span>
                  </label>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`wallet-num-${walletKey}`}
                      className="block text-[11px] font-medium text-zinc-400"
                    >
                      Nomor Tujuan {walletKey}
                    </label>
                    <input
                      id={`wallet-num-${walletKey}`}
                      type="text"
                      value={cfg.accountNumber}
                      disabled={!cfg.enabled}
                      onChange={(e) =>
                        handleWalletChange(
                          walletKey,
                          'accountNumber',
                          e.target.value
                        )
                      }
                      placeholder="0812-xxxx-xxxx"
                      className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-[#0d0d12] px-3 font-mono-tabular text-xs text-zinc-100 focus:border-amber-500 focus:outline-none disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`wallet-name-${walletKey}`}
                      className="block text-[11px] font-medium text-zinc-400"
                    >
                      Atas Nama (a.n.)
                    </label>
                    <input
                      id={`wallet-name-${walletKey}`}
                      type="text"
                      value={cfg.accountName}
                      disabled={!cfg.enabled}
                      onChange={(e) =>
                        handleWalletChange(
                          walletKey,
                          'accountName',
                          e.target.value
                        )
                      }
                      placeholder="Nama Pemilik Akun"
                      className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-[#0d0d12] px-3 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
          >
            {errorMsg}
          </p>
        )}

        {savedNotice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300"
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>
              Pengaturan E-Wallet &amp; QRIS berhasil disimpan dan langsung aktif di Checkout Klien.
            </span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Simpan Pengaturan Pembayaran</span>
          </button>
        </div>
      </form>
    </section>
  );
};
