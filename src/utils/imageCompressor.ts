import {
  ALLOWED_DOC_MIME_TYPES,
  MAX_DOC_DATA_URL_LENGTH,
  MAX_RAW_UPLOAD_BYTES,
  isSafeImageDataUrl,
} from './driverOnboarding';

export interface CompressedImageResult {
  fileName: string;
  mimeType: 'image/jpeg';
  dataUrl: string;
  sizeBytes: number;
}

/**
 * Validates and compresses an uploaded identity/vehicle image in the browser
 * so it stays strictly safe and comfortably within Firestore document size limits.
 */
export async function compressDocumentImage(
  file: File,
  maxDimension: number = 960
): Promise<CompressedImageResult> {
  if (!ALLOWED_DOC_MIME_TYPES.includes(file.type as (typeof ALLOWED_DOC_MIME_TYPES)[number])) {
    throw new Error('Format non accepté. Utilisez une image JPG, PNG ou WebP.');
  }
  if (file.size > MAX_RAW_UPLOAD_BYTES) {
    throw new Error('Fichier trop lourd (maximum 5 Mo avant compression).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Impossible de lire cette image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Compression d’image indisponible sur ce navigateur.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.76;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_DOC_DATA_URL_LENGTH - 8000 && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (!isSafeImageDataUrl(dataUrl)) {
      throw new Error('Image trop volumineuse même après compression. Choisissez une photo plus légère.');
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'document.jpg';
    const base64Part = dataUrl.split(',')[1] || '';
    const approxBytes = Math.round((base64Part.length * 3) / 4);

    return {
      fileName: cleanName.replace(/\.(png|webp)$/i, '.jpg'),
      mimeType: 'image/jpeg',
      dataUrl,
      sizeBytes: approxBytes,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
