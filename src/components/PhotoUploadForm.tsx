import React, { useRef, useState } from 'react';
import {
  Check,
  FileImage,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { PhotoItem } from '../types/alako';
import { compressImageToPreview } from '../services/imageCompression';
import { formatRupiah, getNextPhotoCode } from '../services/storageService';

interface QueuedDraftPhoto {
  tempId: string;
  code: string;
  title: string;
  previewUrl: string;
  width: number;
  height: number;
  originalSizeKB: number;
  compressedSizeKB: number;
  price: number;
}

interface PhotoUploadFormProps {
  existingPhotos: PhotoItem[];
  onPublishPhotos: (photos: PhotoItem[]) => Promise<void>;
}

const CATEGORIES = [
  'Wedding',
  'Pre-Wedding',
  'Wisuda',
  'Editorial',
  'Fashion',
  'Event',
  'Keluarga',
];

const PUBLISH_CHUNK_SIZE = 25;

function extractNextPhotoNumber(existingPhotos: PhotoItem[]): number {
  const nextCode = getNextPhotoCode(existingPhotos);
  const match = String(nextCode || '').match(/(\d+)$/);
  const parsed = match ? parseInt(match[1], 10) : 1;
  return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}

export const PhotoUploadForm: React.FC<PhotoUploadFormProps> = ({
  existingPhotos,
  onPublishPhotos,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sessionName, setSessionName] = useState('');
  const [category, setCategory] = useState('Wedding');
  const [bulkPrice, setBulkPrice] = useState('35000');
  const [drafts, setDrafts] = useState<QueuedDraftPhoto[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishProgress, setPublishProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const processFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) =>
      f.type.startsWith('image/')
    );
    if (imageFiles.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Pilih file gambar yang valid (JPG, PNG, atau WEBP).',
      });
      return;
    }

    setIsCompressing(true);
    setFeedback(null);

    try {
      const startNum = extractNextPhotoNumber(existingPhotos) + drafts.length;
      const defaultPrice = Math.max(1000, parseInt(bulkPrice, 10) || 25000);
      const processed: QueuedDraftPhoto[] = [];

      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        const compressed = await compressImageToPreview(file, 800, 0.6);
        const num = startNum + i;
        const numStr = String(num).padStart(3, '0');
        const cleanTitle = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim();

        processed.push({
          tempId: `draft-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          code: `ALK-${numStr}`,
          title: cleanTitle || `Frame ${numStr}`,
          previewUrl: compressed.previewUrl,
          width: compressed.width,
          height: compressed.height,
          originalSizeKB: compressed.originalSizeKB,
          compressedSizeKB: compressed.compressedSizeKB,
          price: defaultPrice,
        });
      }

      setDrafts((prev) => [...prev, ...processed]);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat mengompresi gambar.',
      });
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleApplyBulkPrice = () => {
    const parsed = Math.max(0, parseInt(bulkPrice, 10) || 0);
    setDrafts((prev) => prev.map((d) => ({ ...d, price: parsed })));
  };

  const handleUpdateDraft = (
    tempId: string,
    patch: Partial<Pick<QueuedDraftPhoto, 'title' | 'code' | 'price'>>
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d))
    );
  };

  const handleRemoveDraft = (tempId: string) => {
    setDrafts((prev) => prev.filter((d) => d.tempId !== tempId));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (drafts.length === 0 || isPublishing) {
      if (drafts.length === 0) {
        setFeedback({
          type: 'error',
          message: 'Tambahkan minimal 1 file foto terlebih dahulu.',
        });
      }
      return;
    }
    const cleanSession = sessionName.trim() || `Sesi ${category}`;

    setIsPublishing(true);
    setFeedback(null);
    setPublishProgress({ done: 0, total: drafts.length });

    try {
      const now = new Date().toISOString();
      const itemsToPublish: PhotoItem[] = drafts.map((d, index) => ({
        id: `photo-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
        code: d.code.trim() || `ALK-${String(index + 1).padStart(3, '0')}`,
        title: d.title.trim() || d.code,
        sessionName: cleanSession,
        category,
        previewUrl: d.previewUrl,
        price: Math.max(0, d.price),
        width: d.width,
        height: d.height,
        compressedSizeKB: d.compressedSizeKB,
        createdAt: now,
      }));

      for (let i = 0; i < itemsToPublish.length; i += PUBLISH_CHUNK_SIZE) {
        const chunk = itemsToPublish.slice(i, i + PUBLISH_CHUNK_SIZE);
        await onPublishPhotos(chunk);
        const done = Math.min(i + chunk.length, itemsToPublish.length);
        setPublishProgress({ done, total: itemsToPublish.length });
        setDrafts((prev) => prev.slice(chunk.length));
      }

      setSessionName('');
      setFeedback({
        type: 'success',
        message: `${itemsToPublish.length} foto preview terkompresi berhasil diterbitkan ke Galeri Klien.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Gagal menerbitkan foto.',
      });
    } finally {
      setIsPublishing(false);
      setPublishProgress(null);
    }
  };

  return (
    <section
      id="upload-foto"
      className="rounded-2xl border border-white/[0.08] bg-[#0e0e13] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-zinc-50">
            Upload &amp; Atur Harga Preview
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Foto otomatis dikompresi via HTML5 Canvas (maks. lebar 800px, kualitas 60%) sebelum masuk ke galeri klien.
          </p>
        </div>
        <span className="font-mono-tabular text-xs text-amber-400 shrink-0">
          Max 800px · JPEG 60%
        </span>
      </div>

      <form onSubmit={handlePublish} className="mt-5 space-y-5">
        {/* Album / Session Metadata & Bulk Price */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="album-session"
              className="block text-xs font-medium text-zinc-400"
            >
              Nama Album / Sesi Klien
            </label>
            <input
              id="album-session"
              type="text"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="Contoh: Wisuda UGM - Ardi"
              className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#14141b] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="album-category"
              className="block text-xs font-medium text-zinc-400"
            >
              Kategori Pemotretan
            </label>
            <select
              id="album-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#14141b] px-3 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="bulk-price"
              className="block text-xs font-medium text-zinc-400"
            >
              Harga Massal per Foto (Rp)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="bulk-price"
                type="number"
                min={0}
                step={1000}
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/10 bg-[#14141b] px-3 font-mono-tabular text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyBulkPrice}
                disabled={drafts.length === 0 || isPublishing}
                className="h-10 shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Terapkan Semua
              </button>
            </div>
          </div>
        </div>

        {/* Drag & Drop File Picker */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              void processFiles(e.dataTransfer.files);
            }
          }}
          className={`relative flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
            isDragging
              ? 'border-amber-400 bg-amber-500/10'
              : 'border-white/15 bg-[#121218] hover:border-amber-500/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            aria-label="Pilih beberapa file foto dari perangkat"
            onChange={(e) => {
              if (e.target.files?.length) {
                void processFiles(e.target.files);
              }
            }}
            className="hidden"
          />

          {isCompressing ? (
            <div className="flex flex-col items-center gap-2 text-amber-300">
              <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              <p className="text-sm font-medium">
                Mengompresi gambar ke versi preview 800px...
              </p>
            </div>
          ) : (
            <>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <Upload className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-medium text-zinc-200">
                Tarik &amp; lepas beberapa foto di sini, atau pilih dari perangkat
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Mendukung multi-upload JPG, PNG, WEBP. File asli Anda tetap aman di perangkat.
              </p>
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-zinc-100 transition-colors hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-50"
              >
                <FileImage className="h-4 w-4" aria-hidden="true" />
                <span>Pilih File Foto</span>
              </button>
            </>
          )}
        </div>

        {/* Draft Queue with Individual Price & Code Controls */}
        {drafts.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-300">
                Antrean Preview Siap Terbit ({drafts.length} foto)
              </h3>
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => setDrafts([])}
                className="text-xs text-zinc-400 hover:text-rose-400 disabled:opacity-50"
              >
                Hapus Antrean
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {drafts.map((draft) => (
                <div
                  key={draft.tempId}
                  className="flex items-start gap-3.5 rounded-xl border border-white/[0.08] bg-[#14141b] p-3"
                >
                  <img
                    src={draft.previewUrl}
                    alt={draft.title}
                    className="h-20 w-20 shrink-0 rounded-lg object-cover border border-white/10"
                  />

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draft.code}
                        onChange={(e) =>
                          handleUpdateDraft(draft.tempId, { code: e.target.value })
                        }
                        aria-label="Kode foto"
                        className="h-8 w-24 rounded-md border border-white/10 bg-[#0d0d12] px-2 font-mono-tabular text-xs font-semibold text-amber-400 focus:border-amber-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) =>
                          handleUpdateDraft(draft.tempId, { title: e.target.value })
                        }
                        aria-label="Judul foto"
                        className="h-8 min-w-0 flex-1 rounded-md border border-white/10 bg-[#0d0d12] px-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDraft(draft.tempId)}
                        aria-label={`Hapus ${draft.code}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-white/5 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono-tabular text-[11px] text-zinc-400 truncate">
                        {draft.width}×{draft.height}px · {draft.originalSizeKB}KB →{' '}
                        <span className="text-emerald-400">{draft.compressedSizeKB}KB</span>
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-zinc-500">Rp</span>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={draft.price}
                          onChange={(e) =>
                            handleUpdateDraft(draft.tempId, {
                              price: Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          aria-label={`Harga untuk ${draft.code}`}
                          className="h-8 w-24 rounded-md border border-white/10 bg-[#0d0d12] px-2 text-right font-mono-tabular text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {feedback.type === 'success' && <Check className="h-4 w-4 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-zinc-500">
            {drafts.length > 0
              ? `Total nilai katalog antrean: ${formatRupiah(
                  drafts.reduce((acc, d) => acc + d.price, 0)
                )}`
              : 'Belum ada foto dalam antrean upload.'}
          </p>

          <button
            type="submit"
            disabled={drafts.length === 0 || isCompressing || isPublishing}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isPublishing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>
                  Menerbitkan{' '}
                  {publishProgress
                    ? `${publishProgress.done}/${publishProgress.total}`
                    : drafts.length}{' '}
                  Foto...
                </span>
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>
                  Terbitkan {drafts.length > 0 ? `${drafts.length} Foto` : ''} ke Galeri
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
};