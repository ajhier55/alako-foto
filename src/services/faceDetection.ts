import * as faceapi from 'face-api.js';

let modelsLoaded = false;

// Gunakan CDN agar tidak perlu menaruh file model puluhan MB di folder public/models
const MODEL_URL =
  'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';

export async function loadFaceModels(): Promise<void> {
  if (modelsLoaded) return;
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
    ]);
    modelsLoaded = true;
  } catch (err) {
    console.error('Gagal memuat model wajah dari CDN:', err);
    throw new Error(
      'Gagal memuat model deteksi wajah. Pastikan koneksi internet aktif.'
    );
  }
}

export async function detectFace(
  imageElement: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
): Promise<
  faceapi.WithFaceDescriptor<
    faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection }, faceapi.FaceLandmarks68>
  > | null
> {
  await loadFaceModels();
  const detection = await faceapi
    .detectSingleFace(
      imageElement,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 })
    )
    .withFaceLandmarks()
    .withFaceDescriptor();
  return detection || null;
}

export function compareFaces(descriptor1: Float32Array, descriptor2: Float32Array): number {
  const distance = faceapi.euclideanDistance(descriptor1, descriptor2);
  return 1 - distance; // Nilai 0 - 1 (semakin tinggi semakin mirip)
}

export function findMatchingPhotos(
  queryDescriptor: Float32Array,
  photoDescriptors: { photoId: string; descriptor: Float32Array }[],
  threshold: number = 0.48 // Disesuaikan agar pencocokan foto event/wedding lebih toleran
): string[] {
  const matches: { photoId: string; similarity: number }[] = [];
  for (const item of photoDescriptors) {
    const similarity = compareFaces(queryDescriptor, item.descriptor);
    if (similarity >= threshold) {
      matches.push({ photoId: item.photoId, similarity });
    }
  }
  matches.sort((a, b) => b.similarity - a.similarity);
  return matches.map((m) => m.photoId);
}
