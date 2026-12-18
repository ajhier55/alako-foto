import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Scan, Loader2, X, Upload, RefreshCw } from 'lucide-react';
import { loadFaceModels, detectFace } from '../services/faceDetection';

interface FaceScanProps {
  onScan: (descriptor: Float32Array) => void;
  onClose: () => void;
}

export const FaceScan: React.FC<FaceScanProps> = ({ onScan, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          'Kamera tidak didukung di alamat HTTP biasa pada HP. Gunakan HTTPS (Vercel) atau pilih "Upload Foto Selfie" di bawah.'
        );
        return;
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
      setError(null);
    } catch {
      setError(
        'Tidak dapat mengakses kamera. Pastikan izin kamera diberikan, atau gunakan tombol "Upload Foto Selfie".'
      );
    }
  }, [stopCamera]);

  useEffect(() => {
    let active = true;
    loadFaceModels()
      .then(() => {
        if (active) setModelsReady(true);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat model deteksi wajah. Periksa koneksi internet.'
          );
        }
      });

    return () => {
      active = false;
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (modelsReady) {
      void startCamera();
    }
  }, [modelsReady, startCamera]);

  const captureAndScan = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !modelsReady) return;
    setIsScanning(true);
    setError(null);

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const detection = await detectFace(canvas);
        if (detection) {
          stopCamera();
          onScan(detection.descriptor);
        } else {
          setError('Wajah tidak terdeteksi. Coba lagi dengan pencahayaan lebih baik.');
        }
      }
    } catch {
      setError('Gagal mendeteksi wajah. Coba lagi.');
    } finally {
      setIsScanning(false);
    }
  }, [onScan, stopCamera, modelsReady]);

  const handleUploadSelfie = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !modelsReady) return;
    setIsScanning(true);
    setError(null);

    try {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.src = url;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const detection = await detectFace(img);
      URL.revokeObjectURL(url);

      if (detection) {
        stopCamera();
        onScan(detection.descriptor);
      } else {
        setError('Wajah tidak terdeteksi di foto tersebut. Coba foto selfie lain yang lebih jelas.');
      }
    } catch {
      setError('Gagal membaca foto selfie. Coba lagi.');
    } finally {
      setIsScanning(false);
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#0e0e13] p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold text-zinc-50">
            Scan Wajah
          </h3>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-zinc-400 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-center text-xs text-rose-300">
            <p>{error}</p>
            {modelsReady && (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="mt-2 inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-zinc-100 hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Coba Kamera Lagi</span>
              </button>
            )}
          </div>
        )}

        {!modelsReady && !error ? (
          <div className="flex flex-col items-center gap-2 py-8 text-amber-300">
            <Loader2 className="h-7 w-7 animate-spin" />
            <p className="text-sm">Memuat model deteksi wajah...</p>
          </div>
        ) : (
          <>
            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black min-h-[220px]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-auto object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-44 w-36 rounded-full border-2 border-amber-400/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]" />
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-zinc-400">
              Posisikan wajah di dalam lingkaran, atau upload foto selfie Anda.
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={captureAndScan}
                disabled={isScanning || !cameraReady}
                className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <Scan className="h-4 w-4" />
                    <span>Scan dari Kamera</span>
                  </>
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleUploadSelfie}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isScanning || !modelsReady}
                className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-zinc-100 hover:bg-white/10 disabled:opacity-40"
              >
                <Upload className="h-4 w-4" />
                <span>Upload Foto Selfie</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};