import React, { useState, useCallback } from 'react';
import { Copy, Check, Share2, ExternalLink, Download, Loader2 } from 'lucide-react';

interface ShareLinkProps {
  sessionName: string;
  baseUrl: string;
}

export const ShareLink: React.FC<ShareLinkProps> = ({ sessionName, baseUrl }) => {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const productionUrl = 'https://alako-foto.vercel.app';
  const isLocalhost =
    baseUrl.includes('localhost') ||
    baseUrl.includes('127.0.0.1') ||
    baseUrl.startsWith('file://') ||
    baseUrl.startsWith('tauri://') ||
    baseUrl.trim() === '';

  const defaultBaseUrl = isLocalhost ? productionUrl : baseUrl.replace(/\/$/, '');
  const [customBaseUrl, setCustomBaseUrl] = useState(defaultBaseUrl);

  const encodedSession = encodeURIComponent(sessionName);
  const cleanBaseUrl = (customBaseUrl.trim() || productionUrl).replace(/\/$/, '');
  const shareUrl = `${cleanBaseUrl}?mode=client&session=${encodedSession}`;

  const qrPreviewUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&data=${encodeURIComponent(shareUrl)}`;
  const qrHiResUrl = `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&margin=24&data=${encodeURIComponent(shareUrl)}`;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [shareUrl]);

  const handleDownloadQr = useCallback(async () => {
    setIsDownloading(true);
    const safeSessionName = sessionName
      .trim()
      .replace(/[^a-zA-Z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'galeri';
    const fileName = `qr-alako-foto-${safeSessionName}.png`;

    try {
      // Ambil QR hi-res sebagai blob agar bisa digambar ke canvas dengan bingkai cetak
      const response = await fetch(qrHiResUrl);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Gagal memuat gambar QR'));
        img.src = objectUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1220;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        // Latar kartu putih bersih siap cetak
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Bingkai emas tipis
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 6;
        ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

        // Judul ALAKO FOTO
        ctx.fillStyle = '#09090b';
        ctx.font = 'bold 46px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ALAKO FOTO', canvas.width / 2, 110);

        // Nama Sesi
        ctx.fillStyle = '#52525b';
        ctx.font = '500 28px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(sessionName, canvas.width / 2, 158);

        // Gambar QR Code
        ctx.drawImage(qrImg, 100, 200, 800, 800);

        // Teks instruksi bawah
        ctx.fillStyle = '#18181b';
        ctx.font = '600 28px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText('Scan untuk Lihat & Pilih Foto Anda', canvas.width / 2, 1068);

        ctx.fillStyle = '#71717a';
        ctx.font = '400 20px "JetBrains Mono", monospace';
        ctx.fillText(cleanBaseUrl.replace(/^https?:\/\//, ''), canvas.width / 2, 1114);

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Fallback jika canvas tidak tersedia
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      URL.revokeObjectURL(objectUrl);
    } catch {
      // Fallback langsung buka gambar QR hi-res di tab baru jika diblokir CORS/jaringan
      window.open(qrHiResUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setIsDownloading(false);
    }
  }, [qrHiResUrl, sessionName, cleanBaseUrl]);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0e0e13] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-zinc-200">Bagikan Galeri</h3>
        </div>
        <button
          type="button"
          onClick={() => void handleDownloadQr()}
          disabled={isDownloading}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 disabled:opacity-50 whitespace-nowrap"
        >
          {isDownloading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Memproses...</span>
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              <span>Download QR</span>
            </>
          )}
        </button>
      </div>

      <p className="text-xs text-zinc-400">
        Klien dapat scan QR code atau buka link untuk melihat foto sesi &quot;{sessionName}&quot;.
      </p>

      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white p-2">
          <img
            src={qrPreviewUrl}
            alt={`QR Code ${sessionName}`}
            className="h-full w-full object-contain"
          />
        </div>

        <div className="flex-1 w-full space-y-2">
          <div>
            <label className="block text-[10px] text-zinc-500 mb-1">
              Alamat Server (gunakan domain Vercel atau IP Wi-Fi laptop untuk tes lokal)
            </label>
            <input
              type="text"
              value={customBaseUrl}
              onChange={(e) => setCustomBaseUrl(e.target.value)}
              placeholder="https://alako-foto.vercel.app"
              className="w-full rounded-lg border border-white/10 bg-[#14141b] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400/50"
            />
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#14141b] px-3 py-2">
            <span className="truncate text-xs text-zinc-300 flex-1">{shareUrl}</span>
            <button
              type="button"
              onClick={handleCopy}
              title="Salin link"
              className="shrink-0 text-amber-400 hover:text-amber-300"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Buka link di tab baru"
              className="shrink-0 text-zinc-400 hover:text-zinc-200"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          {isLocalhost && (
            <p className="text-[10px] text-amber-400/90">
              Terdeteksi berjalan di lokal. QR otomatis diarahkan ke domain publik agar bisa dibuka HP klien. Jika mau tes satu Wi-Fi, ganti alamat di atas ke IP laptop (contoh: <code>http://192.168.1.6:3000</code>).
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
