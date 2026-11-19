import { failed, succeeded } from "./serviceResult";
import type { ServiceResult } from "./serviceResult";

/** Yüklemeye hazır görsel dosyası. */
export type EncodedImage = {
  blob: Blob;
  contentType: string; // "image/webp" ya da "image/jpeg"
  extension: string; // "webp" ya da "jpg"
};

/** Kaynak görselde kullanılacak dikdörtgen. */
export type SourceRect = { x: number; y: number; width: number; height: number };

// WebP tercih edilir; tarayıcı WebP üretemezse (bazı Safari sürümleri) JPEG'e düşülür.
const OUTPUT_FORMATS = [
  { contentType: "image/webp", extension: "webp" },
  { contentType: "image/jpeg", extension: "jpg" },
];

/** Dosyayı açar; telefon fotoğraflarındaki dönüklük bilgisi (EXIF yönü) uygulanır. */
export async function decodeImageFile(file: File): Promise<ServiceResult<ImageBitmap>> {
  try {
    return succeeded(await createImageBitmap(file, { imageOrientation: "from-image" }));
  } catch {
    return failed("Bu görsel okunamadı. Başka bir JPG, PNG ya da WebP dene.");
  }
}

/** Görselin source bölümünü verilen boyutta bir tuvale çizer. Tuval oluşturulamazsa null döner. */
export function renderToCanvas(bitmap: ImageBitmap, source: SourceRect, outputWidth: number, outputHeight: number): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#ffffff"; // saydam alanlar JPEG'de siyah çıkmasın
  context.fillRect(0, 0, outputWidth, outputHeight);
  context.drawImage(bitmap, source.x, source.y, source.width, source.height, 0, 0, outputWidth, outputHeight);
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, contentType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, contentType, quality));
}

/**
 * Tuvali maxBytes'a sığana kadar sıkıştırır: önce WebP'yi, olmazsa JPEG'i, her birini qualities sırasıyla dener.
 * Yeniden kodlandığı için fotoğraftaki konum gibi gizli bilgiler (EXIF) de silinir. Sığmazsa null döner.
 */
export async function encodeUnderLimit(canvas: HTMLCanvasElement, maxBytes: number, qualities: number[]): Promise<EncodedImage | null> {
  for (const format of OUTPUT_FORMATS) {
    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, format.contentType, quality);
      if (!blob || blob.type !== format.contentType) break; // bu tür desteklenmiyor; sıradaki türe geç
      if (blob.size <= maxBytes) return { blob, contentType: format.contentType, extension: format.extension };
    }
  }
  return null;
}
