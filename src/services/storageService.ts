import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getFirebaseStorage } from './firebase';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB source file limit
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export type ImageStorageMode = 'inline' | 'cloudinary' | 'firebase';

export function getActiveStorageMode(): ImageStorageMode {
  const configured = (import.meta.env.VITE_IMAGE_STORAGE_PROVIDER as string | undefined)
    ?.trim()
    .toLowerCase();
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

  if (configured === 'firebase') return 'firebase';
  if (configured === 'cloudinary' || (cloudName && uploadPreset)) return 'cloudinary';
  return 'inline';
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Compresses an image client-side into a lightweight WebP/JPEG data URL
 * so the app works 100% free on Firebase Spark plan with zero credit card or Storage upgrade.
 */
async function compressImageToDataUrl(
  file: File,
  maxDimension: number,
  maxBytes: number
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image compression is not supported in this browser.');
    ctx.drawImage(img, 0, 0, width, height);

    // Try progressively lower quality so the resulting data URL stays compact for Firestore docs
    for (const mime of ['image/webp', 'image/jpeg'] as const) {
      for (const quality of [0.78, 0.65, 0.52, 0.4]) {
        const dataUrl = canvas.toDataURL(mime, quality);
        if (dataUrl.length <= maxBytes) {
          return dataUrl;
        }
      }
    }

    throw new Error(
      'Image is still too large after compression. Please use a smaller photo or paste an external image link.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadToCloudinaryFree(
  file: File,
  restaurantId: string,
  folder: 'brand' | 'menus' | 'items'
): Promise<string> {
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim();
  const uploadPreset = (
    import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined
  )?.trim();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Cloudinary free upload is not configured yet. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in .env.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', `menumedia/${restaurantId}/${folder}`);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Free image upload to Cloudinary failed. Check your unsigned upload preset.');
  }
  const data = (await response.json()) as { secure_url?: string };
  if (!data.secure_url) {
    throw new Error('Cloudinary did not return an image URL.');
  }
  return data.secure_url;
}

/**
 * Free-first restaurant image upload:
 * 1. Cloudinary Free Tier (if configured in .env — 25 GB free CDN, no credit card)
 * 2. Firebase Storage (only if VITE_IMAGE_STORAGE_PROVIDER=firebase on Blaze plan)
 * 3. Default "inline": client-side compressed WebP/JPEG data URL (100% free Spark plan)
 */
export async function uploadRestaurantImage(
  restaurantId: string,
  folder: 'brand' | 'menus' | 'items',
  file: File
): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or AVIF images are allowed.');
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const mode = getActiveStorageMode();

  if (mode === 'cloudinary') {
    return uploadToCloudinaryFree(file, restaurantId, folder);
  }

  if (mode === 'firebase') {
    const storage = getFirebaseStorage();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `restaurants/${restaurantId}/${folder}/${Date.now()}-${safeName}`;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, file, { contentType: file.type });
    return getDownloadURL(storageRef);
  }

  // Default 100% free Spark-plan mode: compact compressed WebP/JPEG data URL
  const maxDimension = folder === 'brand' ? 900 : 600;
  const maxDataUrlChars = folder === 'brand' ? 220_000 : 140_000;
  return compressImageToDataUrl(file, maxDimension, maxDataUrlChars);
}
