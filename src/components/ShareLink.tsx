import React, { useState, useCallback } from 'react';
import { Copy, Check, Share2, ExternalLink } from 'lucide-react';

interface ShareLinkProps {
  sessionName: string;
  baseUrl: string;
}

export const ShareLink: React.FC<ShareLinkProps> = ({ sessionName, baseUrl }) => {
  const [copied, setCopied] = useState(false);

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

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0e0e13] p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Share2 className="h-4 w-4 text-amber-400" />
        <h3 className="text-sm font-semibold text-zinc-200">Bagikan Galeri</h3>
      </div>

      <p className="text-xs text-zinc-400">
        Klien dapat scan QR code atau buka link untuk melihat foto sesi &quot;{sessionName}&quot;.
      </p>

      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white p-2">
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&data=${encodeURIComponent(shareUrl)}`}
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
